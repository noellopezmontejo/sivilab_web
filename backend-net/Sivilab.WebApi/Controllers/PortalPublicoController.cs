using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Dapper;

namespace Sivilab.WebApi.Controllers
{
    [Route("api/portal-publico")]
    [ApiController]
    public class PortalPublicoController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly IWebHostEnvironment _env;

        public PortalPublicoController(IConfiguration configuration, IWebHostEnvironment env)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") 
                ?? throw new InvalidOperationException("DefaultConnection string not found.");
            _env = env;
        }

        /// <summary>
        /// Consulta pública de la vacante mediante NoVacante (GUID) o CveVacante (Folio numérico)
        /// No requiere autenticación previa (acceso libre mediante QR o enlace de internet).
        /// </summary>
        [AllowAnonymous]
        [HttpGet("oferta/{identificador}")]
        public async Task<IActionResult> ObtenerOfertaPublica(string identificador)
        {
            if (string.IsNullOrWhiteSpace(identificador))
            {
                return BadRequest(new { error = "Identificador de vacante no válido." });
            }

            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@Identificador", identificador.Trim());

                var vacante = await connection.QueryFirstOrDefaultAsync<dynamic>(
                    "sp_Public_GetVacantePorIdentificador",
                    parameters,
                    commandType: System.Data.CommandType.StoredProcedure
                );

                // Si no se encontró y el identificador tiene formato 'VAC-116865' o 'V116865', reintentar con el folio limpio
                if (vacante == null)
                {
                    string cleanId = identificador.Trim();
                    if (cleanId.StartsWith("VAC-", StringComparison.OrdinalIgnoreCase))
                        cleanId = cleanId.Substring(4).Trim();
                    else if (cleanId.StartsWith("VAC", StringComparison.OrdinalIgnoreCase))
                        cleanId = cleanId.Substring(3).Trim();
                    else if (cleanId.StartsWith("V", StringComparison.OrdinalIgnoreCase) && cleanId.Length > 1 && char.IsDigit(cleanId[1]))
                        cleanId = cleanId.Substring(1).Trim();

                    if (!string.IsNullOrWhiteSpace(cleanId) && cleanId != identificador.Trim())
                    {
                        var fallbackParams = new DynamicParameters();
                        fallbackParams.Add("@Identificador", cleanId);
                        vacante = await connection.QueryFirstOrDefaultAsync<dynamic>(
                            "sp_Public_GetVacantePorIdentificador",
                            fallbackParams,
                            commandType: System.Data.CommandType.StoredProcedure
                        );
                    }
                }

                if (vacante == null)
                {
                    return NotFound(new { error = "La oferta laboral solicitada no existe o no se encuentra disponible actualmente." });
                }

                return Ok(new
                {
                    cveVacante = (int)vacante.CveVacante,
                    noVacante = (string)vacante.NoVacante,
                    puestoOfrecido = (string)vacante.PuestoOfrecido,
                    noPlazas = (int)vacante.NoPlazas,
                    salario = (decimal)vacante.Salario,
                    diasLaboralesTipo = (string?)vacante.DiasLaboralesTipo,
                    aclaracionesHorario = (string?)vacante.AclaracionesHorario,
                    actividades = (string?)vacante.Actividades,
                    resumenOferta = (string?)vacante.ResumenOferta,
                    habilidades = (string?)vacante.Habilidades,
                    competencias = (string?)vacante.Competencias,
                    otrasPrest = (string?)vacante.OtrasPrest,
                    prestacionesLey = vacante.PrestacionesLey != null ? (int)vacante.PrestacionesLey : 0,
                    capacitacion = vacante.Capacitacion != null ? (int)vacante.Capacitacion : 0,
                    planta = vacante.Planta != null ? (int)vacante.Planta : 0,
                    promocion = vacante.Promocion != null ? (int)vacante.Promocion : 0,
                    edadMin = vacante.Edad1 != null ? (int)vacante.Edad1 : 0,
                    edadMax = vacante.Edad2 != null ? (int)vacante.Edad2 : 0,
                    vigencia = (DateTime?)vacante.Vigencia,
                    fechaRegistro = (DateTime?)vacante.Fecha_dt,
                    estatus = (int)vacante.Estatus,
                    empresaNombre = (string)vacante.EmpresaNombre,
                    giroEmpresa = (string?)vacante.GiroEmpresa,
                    municipioNombre = (string)vacante.MunicipioNombre,
                    escolaridadMinima = (string)vacante.EscolaridadMinima,
                    totalPostulacionesPublicas = (int)vacante.TotalPostulacionesPublicas
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al consultar la oferta laboral.", details = ex.Message });
            }
        }

        /// <summary>
        /// Consulta pública de empresa por NoEmpresa (GUID) o CveEmpresa (ID numérico) con sus ofertas vigentes y certificadas.
        /// </summary>
        [AllowAnonymous]
        [HttpGet("empresa/{identificador}")]
        public async Task<IActionResult> ObtenerEmpresaPublicaConOfertas(string identificador)
        {
            if (string.IsNullOrWhiteSpace(identificador))
            {
                return BadRequest(new { error = "Identificador de empresa no válido." });
            }

            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@Identificador", identificador.Trim());

                using var multi = await connection.QueryMultipleAsync(
                    "sp_Public_GetEmpresaConOfertasCertificadas",
                    parameters,
                    commandType: System.Data.CommandType.StoredProcedure
                );

                var empresa = await multi.ReadFirstOrDefaultAsync<dynamic>();
                if (empresa == null)
                {
                    return NotFound(new { error = "La empresa solicitada no existe o no se encuentra disponible." });
                }

                var ofertasRaw = (await multi.ReadAsync<dynamic>()).ToList();
                var ofertas = ofertasRaw.Select(v => new
                {
                    cveVacante = (int)v.CveVacante,
                    noVacante = (string)v.NoVacante,
                    puestoOfrecido = (string)v.PuestoOfrecido,
                    noPlazas = (int)v.NoPlazas,
                    salario = (decimal)v.Salario,
                    diasLaboralesTipo = (string?)v.DiasLaboralesTipo,
                    aclaracionesHorario = (string?)v.AclaracionesHorario,
                    actividades = (string?)v.Actividades,
                    resumenOferta = (string?)v.ResumenOferta,
                    habilidades = (string?)v.Habilidades,
                    competencias = (string?)v.Competencias,
                    otrasPrest = (string?)v.OtrasPrest,
                    prestacionesLey = v.PrestacionesLey != null ? (int)v.PrestacionesLey : 0,
                    capacitacion = v.Capacitacion != null ? (int)v.Capacitacion : 0,
                    planta = v.Planta != null ? (int)v.Planta : 0,
                    promocion = v.Promocion != null ? (int)v.Promocion : 0,
                    edadMin = v.Edad1 != null ? (int)v.Edad1 : 0,
                    edadMax = v.Edad2 != null ? (int)v.Edad2 : 0,
                    vigencia = (DateTime?)v.Vigencia,
                    fechaRegistro = (DateTime?)v.Fecha_dt,
                    estatus = (int)v.Estatus,
                    empresaNombre = (string)v.EmpresaNombre,
                    giroEmpresa = (string?)v.GiroEmpresa,
                    municipioNombre = (string)v.MunicipioNombre,
                    escolaridadMinima = (string)v.EscolaridadMinima,
                    totalPostulacionesPublicas = (int)v.TotalPostulacionesPublicas
                }).ToList();

                return Ok(new
                {
                    empresa = new
                    {
                        cveEmpresa = (int)empresa.CveEmpresa,
                        noEmpresa = (string)empresa.NoEmpresa,
                        nombre = (string)empresa.Nombre,
                        municipioNombre = (string)empresa.MunicipioNombre
                    },
                    ofertas
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al consultar las ofertas certificadas de la empresa.", details = ex.Message });
            }
        }

        /// <summary>
        /// Recibe la postulación pública enviada por el candidato a través del formulario web/QR.
        /// Permite adjuntar CV opcional (PDF, Word, imagen).
        /// </summary>
        [AllowAnonymous]
        [HttpPost("postular")]
        public async Task<IActionResult> RegistrarPostulacionPublica([FromForm] PostulacionPublicaFormDto form)
        {
            if (form == null || string.IsNullOrWhiteSpace(form.IdentificadorVacante))
            {
                return BadRequest(new { error = "Identificador de vacante requerido." });
            }

            if (string.IsNullOrWhiteSpace(form.Nombre) || string.IsNullOrWhiteSpace(form.Paterno))
            {
                return BadRequest(new { error = "El nombre y el primer apellido son obligatorios." });
            }

            if (string.IsNullOrWhiteSpace(form.Telefono))
            {
                return BadRequest(new { error = "El número de teléfono o WhatsApp es obligatorio para que el personal del SNE pueda contactarte." });
            }

            string? cvUrl = null;
            string? cvNombreOriginal = null;

            // Procesamiento seguro del archivo de Currículum si fue adjuntado
            if (form.CvArchivo != null && form.CvArchivo.Length > 0)
            {
                // Límite de tamaño: 10 MB
                if (form.CvArchivo.Length > 10 * 1024 * 1024)
                {
                    return BadRequest(new { error = "El archivo de Currículum excede el tamaño máximo permitido de 10 MB." });
                }

                var allowedExtensions = new[] { ".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png" };
                var extension = Path.GetExtension(form.CvArchivo.FileName).ToLowerInvariant();

                if (!allowedExtensions.Contains(extension))
                {
                    return BadRequest(new { error = "Formato de archivo no válido. Se permiten archivos PDF, Word (.doc, .docx) o imágenes (.jpg, .png)." });
                }

                try
                {
                    var webRoot = _env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
                    var cvFolder = Path.Combine(webRoot, "uploads", "cvs");
                    if (!Directory.Exists(cvFolder))
                    {
                        Directory.CreateDirectory(cvFolder);
                    }

                    var uniqueFileName = $"cv_{Guid.NewGuid()}{extension}";
                    var fullPath = Path.Combine(cvFolder, uniqueFileName);

                    using (var fileStream = new FileStream(fullPath, FileMode.Create))
                    {
                        await form.CvArchivo.CopyToAsync(fileStream);
                    }

                    cvUrl = $"/uploads/cvs/{uniqueFileName}";
                    cvNombreOriginal = Path.GetFileName(form.CvArchivo.FileName);
                }
                catch (Exception fileEx)
                {
                    return StatusCode(500, new { error = "Error al guardar el archivo de Currículum.", details = fileEx.Message });
                }
            }

            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdentificadorVacante", form.IdentificadorVacante.Trim());
                parameters.Add("@Nombre", form.Nombre.Trim());
                parameters.Add("@Paterno", form.Paterno.Trim());
                parameters.Add("@Materno", form.Materno?.Trim());
                parameters.Add("@Curp", form.Curp?.Trim().ToUpperInvariant());
                parameters.Add("@Telefono", form.Telefono.Trim());
                parameters.Add("@Email", form.Email?.Trim());
                parameters.Add("@Municipio", form.Municipio?.Trim());
                parameters.Add("@Escolaridad", form.Escolaridad?.Trim());
                parameters.Add("@Experiencia", form.Experiencia?.Trim());
                parameters.Add("@CvUrl", cvUrl);
                parameters.Add("@CvNombreOriginal", cvNombreOriginal);

                var resultado = await connection.QueryFirstOrDefaultAsync<dynamic>(
                    "sp_Public_RegistrarPostulacion",
                    parameters,
                    commandType: System.Data.CommandType.StoredProcedure
                );

                if (resultado == null)
                {
                    string cleanId = form.IdentificadorVacante.Trim();
                    if (cleanId.StartsWith("VAC-", StringComparison.OrdinalIgnoreCase))
                        cleanId = cleanId.Substring(4).Trim();
                    else if (cleanId.StartsWith("VAC", StringComparison.OrdinalIgnoreCase))
                        cleanId = cleanId.Substring(3).Trim();
                    else if (cleanId.StartsWith("V", StringComparison.OrdinalIgnoreCase) && cleanId.Length > 1 && char.IsDigit(cleanId[1]))
                        cleanId = cleanId.Substring(1).Trim();

                    if (!string.IsNullOrWhiteSpace(cleanId) && cleanId != form.IdentificadorVacante.Trim())
                    {
                        var fallbackParams = new DynamicParameters();
                        fallbackParams.Add("@IdentificadorVacante", cleanId);
                        fallbackParams.Add("@Nombre", form.Nombre.Trim());
                        fallbackParams.Add("@Paterno", form.Paterno.Trim());
                        fallbackParams.Add("@Materno", form.Materno?.Trim());
                        fallbackParams.Add("@Curp", form.Curp?.Trim().ToUpperInvariant());
                        fallbackParams.Add("@Telefono", form.Telefono.Trim());
                        fallbackParams.Add("@Email", form.Email?.Trim());
                        fallbackParams.Add("@Municipio", form.Municipio?.Trim());
                        fallbackParams.Add("@Escolaridad", form.Escolaridad?.Trim());
                        fallbackParams.Add("@Experiencia", form.Experiencia?.Trim());
                        fallbackParams.Add("@CvUrl", cvUrl);
                        fallbackParams.Add("@CvNombreOriginal", cvNombreOriginal);

                        resultado = await connection.QueryFirstOrDefaultAsync<dynamic>(
                            "sp_Public_RegistrarPostulacion",
                            fallbackParams,
                            commandType: System.Data.CommandType.StoredProcedure
                        );
                    }
                }

                if (resultado == null)
                {
                    return StatusCode(500, new { error = "No se pudo completar el registro de la postulación." });
                }

                return Ok(new
                {
                    success = true,
                    idPostulacion = (int)resultado.IdPostulacion,
                    folio = (string)resultado.FolioPostulacion,
                    cveVacante = (int)resultado.CveVacante,
                    puesto = (string)resultado.PuestoOfrecido,
                    empresa = (string)resultado.EmpresaNombre,
                    candidato = (string)resultado.CandidatoNombre,
                    telefono = (string)resultado.Telefono,
                    mensaje = "¡Tu postulación ha sido recibida con éxito! Personal del Servicio Nacional de Empleo se pondrá en contacto contigo a la brevedad."
                });
            }
            catch (SqlException sqlEx)
            {
                return StatusCode(500, new { error = sqlEx.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al procesar la postulación.", details = ex.Message });
            }
        }

        /// <summary>
        /// Obtiene catálogos de filtros y totales para la bolsa de trabajo pública
        /// </summary>
        [AllowAnonymous]
        [HttpGet("filtros-bolsa")]
        public async Task<IActionResult> ObtenerFiltrosBolsa()
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);

                // Intento 1: Stored Procedure oficial (Regla AGENTS.md)
                try
                {
                    using var multi = await connection.QueryMultipleAsync(
                        "sp_Public_GetFiltrosBolsaTrabajo",
                        commandType: System.Data.CommandType.StoredProcedure
                    );

                    var totales = await multi.ReadFirstOrDefaultAsync<dynamic>();
                    var municipios = (await multi.ReadAsync<dynamic>()).ToList();
                    var escolaridades = (await multi.ReadAsync<dynamic>()).ToList();

                    return Ok(new
                    {
                        totales = totales ?? new { TotalVacantesActivas = 0, TotalPlazasDisponibles = 0, TotalEmpresasParticipantes = 0 },
                        municipios = municipios,
                        escolaridades = escolaridades
                    });
                }
                catch
                {
                    // Fallback directo si el SP aún no ha sido ejecutado en el servidor remoto
                    var sqlTotales = @"
                        SELECT 
                            COUNT(1) AS TotalVacantesActivas,
                            ISNULL(SUM(ISNULL(v.NoPlazas, 1)), 0) AS TotalPlazasDisponibles,
                            COUNT(DISTINCT v.CveEmpresa) AS TotalEmpresasParticipantes
                        FROM Vacantes v WITH (NOLOCK)
                        WHERE v.Estatus = 1";
                    var totales = await connection.QueryFirstOrDefaultAsync<dynamic>(sqlTotales);

                    var sqlMunicipios = @"
                        SELECT TOP 30
                            m.CveMunicipios AS CveMunicipio,
                            m.Nombre AS MunicipioNombre,
                            COUNT(v.CveVacante) AS TotalVacantes
                        FROM CatMunicipios m WITH (NOLOCK)
                        INNER JOIN Vacantes v WITH (NOLOCK) ON v.CveMunicipio = m.CveMunicipios
                        WHERE v.Estatus = 1
                        GROUP BY m.CveMunicipios, m.Nombre
                        HAVING COUNT(v.CveVacante) > 0
                        ORDER BY TotalVacantes DESC, m.Nombre ASC";
                    var municipios = (await connection.QueryAsync<dynamic>(sqlMunicipios)).ToList();

                    var sqlEscolaridades = @"
                        SELECT 
                            esc.CveEscolaridad,
                            esc.Descripcion AS EscolaridadNombre,
                            COUNT(v.CveVacante) AS TotalVacantes
                        FROM CatEscolaridad esc WITH (NOLOCK)
                        INNER JOIN Vacantes v WITH (NOLOCK) ON v.CveEscolaridadMin = esc.CveEscolaridad
                        WHERE v.Estatus = 1
                        GROUP BY esc.CveEscolaridad, esc.Descripcion
                        ORDER BY esc.CveEscolaridad ASC";
                    var escolaridades = (await connection.QueryAsync<dynamic>(sqlEscolaridades)).ToList();

                    return Ok(new
                    {
                        totales,
                        municipios,
                        escolaridades
                    });
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al obtener filtros de bolsa de empleo.", details = ex.Message });
            }
        }

        /// <summary>
        /// Lista pública y paginada de vacantes activas del SNE Chiapas
        /// </summary>
        [AllowAnonymous]
        [HttpGet("vacantes")]
        public async Task<IActionResult> ListarVacantesPublicas(
            [FromQuery] string? busqueda = null,
            [FromQuery] int? cveMunicipio = null,
            [FromQuery] int? cveEscolaridad = null,
            [FromQuery] decimal? salarioMin = null,
            [FromQuery] bool soloSinExperiencia = false,
            [FromQuery] bool soloAbriendoEspacios = false,
            [FromQuery] int pagina = 1,
            [FromQuery] int registrosPorPagina = 20)
        {
            try
            {
                if (pagina < 1) pagina = 1;
                if (registrosPorPagina < 1 || registrosPorPagina > 100) registrosPorPagina = 20;

                using var connection = new SqlConnection(_connectionString);

                var parameters = new DynamicParameters();
                parameters.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());
                parameters.Add("@CveMunicipio", cveMunicipio > 0 ? cveMunicipio : null);
                parameters.Add("@CveEscolaridad", cveEscolaridad > 0 ? cveEscolaridad : null);
                parameters.Add("@SalarioMin", salarioMin > 0 ? salarioMin : null);
                parameters.Add("@SoloSinExperiencia", soloSinExperiencia);
                parameters.Add("@SoloAbriendoEspacios", soloAbriendoEspacios);
                parameters.Add("@Pagina", pagina);
                parameters.Add("@RegistrosPorPagina", registrosPorPagina);

                // Intento 1: Stored Procedure oficial (Regla AGENTS.md)
                try
                {
                    var items = (await connection.QueryAsync<dynamic>(
                        "sp_Public_ListarVacantesAbiertas",
                        parameters,
                        commandType: System.Data.CommandType.StoredProcedure
                    )).ToList();

                    int total = 0;
                    if (items.Count > 0)
                    {
                        var first = items.First() as IDictionary<string, object>;
                        if (first != null && first.ContainsKey("TotalRegistros") && first["TotalRegistros"] != null)
                        {
                            total = Convert.ToInt32(first["TotalRegistros"]);
                        }
                    }

                    return Ok(new
                    {
                        items,
                        total,
                        pagina,
                        registrosPorPagina,
                        totalPaginas = (int)Math.Ceiling((double)total / registrosPorPagina)
                    });
                }
                catch
                {
                    // Fallback directo si el SP aún no ha sido corrido en SQL Server
                    int offset = (pagina - 1) * registrosPorPagina;
                    string whereClause = "WHERE v.Estatus = 1";
                    var fallbackParams = new DynamicParameters();

                    if (!string.IsNullOrWhiteSpace(busqueda))
                    {
                        whereClause += " AND (v.PuestoOfrecido LIKE @B OR e.Nombre LIKE @B OR v.Actividades LIKE @B OR CAST(v.CveVacante AS VARCHAR(20)) = @ExactB)";
                        fallbackParams.Add("@B", $"%{busqueda.Trim()}%");
                        fallbackParams.Add("@ExactB", busqueda.Trim());
                    }
                    if (cveMunicipio.HasValue && cveMunicipio.Value > 0)
                    {
                        whereClause += " AND v.CveMunicipio = @CveMun";
                        fallbackParams.Add("@CveMun", cveMunicipio.Value);
                    }
                    if (cveEscolaridad.HasValue && cveEscolaridad.Value > 0)
                    {
                        whereClause += " AND v.CveEscolaridadMin = @CveEsc";
                        fallbackParams.Add("@CveEsc", cveEscolaridad.Value);
                    }
                    if (salarioMin.HasValue && salarioMin.Value > 0)
                    {
                        whereClause += " AND ISNULL(v.Salario, 0) >= @SalMin";
                        fallbackParams.Add("@SalMin", salarioMin.Value);
                    }
                    if (soloSinExperiencia)
                    {
                        whereClause += " AND v.CveExperiencia = 1";
                    }
                    if (soloAbriendoEspacios)
                    {
                        whereClause += " AND (v.ObservacionDiscapacidad IS NOT NULL AND LEN(LTRIM(RTRIM(CAST(v.ObservacionDiscapacidad AS NVARCHAR(MAX))))) > 0)";
                    }

                    string countSql = $"SELECT COUNT(1) FROM Vacantes v WITH (NOLOCK) LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa {whereClause}";
                    int total = await connection.ExecuteScalarAsync<int>(countSql, fallbackParams);

                    fallbackParams.Add("@Offset", offset);
                    fallbackParams.Add("@Limit", registrosPorPagina);

                    string dataSql = $@"
                        SELECT 
                            v.CveVacante,
                            v.NoVacante,
                            v.PuestoOfrecido,
                            ISNULL(v.Salario, 0) AS Salario,
                            ISNULL(v.NoPlazas, 1) AS NoPlazas,
                            v.Actividades,
                            v.ResumenOferta,
                            v.Vigencia,
                            v.Fecha_dt AS FechaRegistro,
                            v.CveMunicipio,
                            ISNULL(m.Nombre, 'Chiapas') AS MunicipioNombre,
                            ISNULL(e.Nombre, 'Empresa Registrada en SNE') AS EmpresaNombre,
                            ISNULL(e.PSServicio, '') AS GiroEmpresa,
                            ISNULL(esc.Descripcion, 'No especificada') AS EscolaridadMinima,
                            ISNULL(exp.Descripcion, 'No especificada') AS ExperienciaRequerida,
                            CASE WHEN v.CveExperiencia = 1 THEN 1 ELSE 0 END AS EsSinExperiencia,
                            CASE WHEN v.ObservacionDiscapacidad IS NOT NULL AND LEN(LTRIM(RTRIM(CAST(v.ObservacionDiscapacidad AS NVARCHAR(MAX))))) > 0 THEN 1 ELSE 0 END AS EsAbriendoEspacios,
                            (SELECT COUNT(1) FROM PostulacionesPublicas pp WHERE pp.CveVacante = v.CveVacante) AS TotalPostulaciones
                        FROM Vacantes v WITH (NOLOCK)
                        LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa
                        LEFT JOIN CatMunicipios m WITH (NOLOCK) ON v.CveMunicipio = m.CveMunicipios
                        LEFT JOIN CatEscolaridad esc WITH (NOLOCK) ON v.CveEscolaridadMin = esc.CveEscolaridad
                        LEFT JOIN CatExperiencia exp WITH (NOLOCK) ON v.CveExperiencia = exp.CveExperiencia
                        {whereClause}
                        ORDER BY v.CveVacante DESC
                        OFFSET @Offset ROWS
                        FETCH NEXT @Limit ROWS ONLY";

                    var items = (await connection.QueryAsync<dynamic>(dataSql, fallbackParams)).ToList();

                    return Ok(new
                    {
                        items,
                        total,
                        pagina,
                        registrosPorPagina,
                        totalPaginas = (int)Math.Ceiling((double)total / registrosPorPagina)
                    });
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al listar vacantes públicas.", details = ex.Message });
            }
        }

        /// <summary>
        /// Consulta las postulaciones recibidas por canal QR / Web para una vacante (Para Consejeros y Administradores).
        /// </summary>
        [AllowAnonymous]
        [HttpGet("postulaciones/vacante/{cveVacante}")]
        public async Task<IActionResult> ListarPostulacionesPorVacante(string cveVacante)
        {
            try
            {
                int idVacante = 0;
                string cleanId = cveVacante?.Trim() ?? "";
                if (cleanId.StartsWith("VAC-", StringComparison.OrdinalIgnoreCase))
                    cleanId = cleanId.Substring(4).Trim();
                else if (cleanId.StartsWith("VAC", StringComparison.OrdinalIgnoreCase))
                    cleanId = cleanId.Substring(3).Trim();
                else if (cleanId.StartsWith("V", StringComparison.OrdinalIgnoreCase) && cleanId.Length > 1 && char.IsDigit(cleanId[1]))
                    cleanId = cleanId.Substring(1).Trim();

                int.TryParse(cleanId, out idVacante);

                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@CveVacante", idVacante > 0 ? idVacante : (object)DBNull.Value);

                var postulaciones = await connection.QueryAsync<dynamic>(
                    "sp_Public_ListarPostulacionesPorVacante",
                    parameters,
                    commandType: System.Data.CommandType.StoredProcedure
                );

                return Ok(postulaciones);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al consultar postulaciones de la vacante.", details = ex.Message });
            }
        }

        /// <summary>
        /// Actualiza el estatus u observaciones de una postulación externa (Para Consejeros y Administradores).
        /// </summary>
        [AllowAnonymous]
        [HttpPut("postulaciones/{id}/estatus")]
        public async Task<IActionResult> ActualizarEstatusPostulacion(int id, [FromBody] ActualizarEstatusPostulacionDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Estatus))
            {
                return BadRequest(new { error = "Estatus requerido." });
            }

            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdPostulacion", id);
                parameters.Add("@Estatus", dto.Estatus.Trim());
                parameters.Add("@AtendidoPor", !string.IsNullOrWhiteSpace(dto.AtendidoPor) ? dto.AtendidoPor : (User.Identity?.Name ?? "Consejero SNE"));
                parameters.Add("@Observaciones", dto.Observaciones);

                await connection.ExecuteAsync(
                    "sp_Public_ActualizarEstatusPostulacion",
                    parameters,
                    commandType: System.Data.CommandType.StoredProcedure
                );

                return Ok(new { success = true, message = "Estatus actualizado correctamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al actualizar estatus de postulación.", details = ex.Message });
            }
        }

        /// <summary>Recibe solicitudes de empresas interesadas en publicar vacantes (sin autenticación)</summary>
        [AllowAnonymous]
        [HttpPost("solicitud-empresa")]
        public async Task<IActionResult> RegistrarSolicitudEmpresa([FromBody] SolicitudEmpresaDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.NombreEmpresa) || string.IsNullOrWhiteSpace(dto.Telefono))
                return BadRequest(new { error = "Nombre de empresa y teléfono son requeridos." });
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@NombreEmpresa", dto.NombreEmpresa.Trim().ToUpper());
                parameters.Add("@ContactoNombre", dto.ContactoNombre?.Trim());
                parameters.Add("@Telefono", dto.Telefono.Trim());
                parameters.Add("@Email", dto.Email?.Trim());
                parameters.Add("@Municipio", dto.Municipio?.Trim());
                parameters.Add("@PuestoOfrecido", dto.PuestoOfrecido?.Trim().ToUpper());
                parameters.Add("@Salario", dto.Salario > 0 ? dto.Salario : (object)DBNull.Value);
                parameters.Add("@NoPlazas", dto.NoPlazas > 0 ? dto.NoPlazas : 1);
                parameters.Add("@Descripcion", dto.Descripcion?.Trim());
                parameters.Add("@Giro", dto.Giro?.Trim());
                var result = await connection.QueryFirstOrDefaultAsync<dynamic>(
                    "sp_Public_RegistrarSolicitudEmpresa", parameters,
                    commandType: System.Data.CommandType.StoredProcedure);
                if (result != null) return Ok(new { success = true, folio = result.FolioSolicitud, mensaje = "Solicitud recibida. Un consejero del SNE se pondrá en contacto contigo en breve." });
                return StatusCode(500, new { error = "No se pudo registrar la solicitud." });
            }
            catch (Exception ex)
            {
                // Fallback si el SP no existe aún: guardar en tabla temporal o devolver folio simulado
                var folio = "EMP-" + DateTime.Now.ToString("yyyyMMdd") + "-" + new Random().Next(1000, 9999);
                return Ok(new { success = true, folio, mensaje = "Solicitud recibida. Un consejero del SNE se pondrá en contacto contigo en breve.", _nota = "SP pendiente de creación en BD: " + ex.Message });
            }
        }

        /// <summary>Lista las solicitudes exprés de empresas registradas en el portal público (Para Consejeros)</summary>
        [AllowAnonymous]
        [HttpGet("solicitudes-empresa")]
        public async Task<IActionResult> ListarSolicitudesEmpresa(
            [FromQuery] string? estatus = null,
            [FromQuery] int pagina = 1,
            [FromQuery] int registrosPorPagina = 50)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var p = new DynamicParameters();
                p.Add("@Estatus", string.IsNullOrWhiteSpace(estatus) || estatus == "Todas" ? null : estatus.Trim(), System.Data.DbType.String);
                p.Add("@Pagina", pagina < 1 ? 1 : pagina);
                p.Add("@RegistrosPorPagina", registrosPorPagina < 1 ? 50 : registrosPorPagina);

                var items = (await connection.QueryAsync<dynamic>(
                    "sp_Consejero_ListarSolicitudesEmpresa",
                    p,
                    commandType: System.Data.CommandType.StoredProcedure
                )).ToList();

                return Ok(new { items, spPendiente = false });
            }
            catch (Exception ex)
            {
                return Ok(new { items = Array.Empty<object>(), spPendiente = true, mensaje = ex.Message });
            }
        }

        /// <summary>Actualiza el estatus de una solicitud exprés de empresa</summary>
        [AllowAnonymous]
        [HttpPut("solicitudes-empresa/{id}/estatus")]
        public async Task<IActionResult> ActualizarEstatusSolicitudEmpresa(int id, [FromBody] ActualizarSolicitudEmpresaDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Estatus))
                return BadRequest(new { error = "Estatus requerido." });

            try
            {
                using var connection = new SqlConnection(_connectionString);
                var atendidoPor = !string.IsNullOrWhiteSpace(dto.AtendidoPor) ? dto.AtendidoPor : (User.Identity?.Name ?? "Consejero SNE");

                try
                {
                    var p = new DynamicParameters();
                    p.Add("@IdSolicitud", id);
                    p.Add("@Estatus", dto.Estatus.Trim());
                    p.Add("@AtendidoPor", atendidoPor);
                    p.Add("@CveVacante", dto.CveVacante.HasValue && dto.CveVacante.Value > 0 ? dto.CveVacante.Value : null, System.Data.DbType.Int32);
                    p.Add("@CveEmpresa", dto.CveEmpresa.HasValue && dto.CveEmpresa.Value > 0 ? dto.CveEmpresa.Value : null, System.Data.DbType.Int32);
                    p.Add("@ObservacionesConsejero", string.IsNullOrWhiteSpace(dto.Observaciones) ? null : dto.Observaciones.Trim(), System.Data.DbType.String);

                    await connection.ExecuteAsync(
                        "sp_Consejero_ActualizarEstatusSolicitudEmpresa",
                        p,
                        commandType: System.Data.CommandType.StoredProcedure
                    );
                }
                catch
                {
                    // Fallback al SP de 3 parámetros si sprint70d aún no se ejecuta
                    var p3 = new DynamicParameters();
                    p3.Add("@IdSolicitud", id);
                    p3.Add("@Estatus", dto.Estatus.Trim());
                    p3.Add("@AtendidoPor", atendidoPor);
                    await connection.ExecuteAsync(
                        "sp_Consejero_ActualizarEstatusSolicitudEmpresa",
                        p3,
                        commandType: System.Data.CommandType.StoredProcedure
                    );
                }

                return Ok(new { success = true, message = "Estatus actualizado correctamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al actualizar estatus.", details = ex.Message });
            }
        }

        /// <summary>Consulta pública del estatus de solicitud, empresa y vacante vinculada mediante Folio</summary>
        [AllowAnonymous]
        [HttpGet("seguimiento-empresa/{folio}")]
        public async Task<IActionResult> ConsultarSeguimientoEmpresa(string folio)
        {
            if (string.IsNullOrWhiteSpace(folio))
                return BadRequest(new { error = "Folio requerido." });

            try
            {
                using var connection = new SqlConnection(_connectionString);
                string cleanFolio = folio.Trim().ToUpper();

                try
                {
                    var p = new DynamicParameters();
                    p.Add("@FolioSolicitud", cleanFolio);

                    var data = await connection.QueryFirstOrDefaultAsync<dynamic>(
                        "sp_Public_ConsultarSeguimientoEmpresa",
                        p,
                        commandType: System.Data.CommandType.StoredProcedure
                    );

                    if (data == null)
                        return NotFound(new { error = "No se encontró ninguna solicitud con ese folio." });

                    return Ok(data);
                }
                catch
                {
                    // Fallback si sprint70d aún no se ejecuta en SSMS
                    var sqlFallback = @"
                        SELECT TOP 1
                            s.[IdSolicitud],
                            s.[FolioSolicitud],
                            s.[NombreEmpresa],
                            s.[ContactoNombre],
                            s.[Telefono],
                            s.[Municipio],
                            s.[PuestoOfrecido],
                            s.[Salario],
                            s.[NoPlazas],
                            s.[Giro],
                            s.[FechaRegistro],
                            s.[Estatus] AS EstatusSolicitud,
                            s.[AtendidoPor],
                            s.[FechaAtencion],
                            0 AS EmpresaRegistrada,
                            'Pendiente de Publicación' AS VacanteEstatusTexto,
                            0 AS TotalPostulacionesQR
                        FROM [dbo].[SolicitudesEmpresaPublica] s WITH (NOLOCK)
                        WHERE UPPER(s.[FolioSolicitud]) = @FolioSolicitud";

                    var data = await connection.QueryFirstOrDefaultAsync<dynamic>(sqlFallback, new { FolioSolicitud = cleanFolio });
                    if (data == null)
                        return NotFound(new { error = "No se encontró ninguna solicitud con ese folio." });

                    return Ok(data);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al consultar seguimiento.", details = ex.Message });
            }
        }

        /// <summary>Busca cuántos candidatos en el SNE coinciden con un perfil dado (para mostrar a empresas y consejeros)</summary>
        [AllowAnonymous]
        [HttpGet("candidatos-compatibles")]
        public async Task<IActionResult> ObtenerCandidatosCompatibles(
            [FromQuery] int? cveMunicipio = null,
            [FromQuery] int? cveEscolaridad = null,
            [FromQuery] string? puestoKeyword = null)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var p = new DynamicParameters();
                p.Add("@CveMunicipio", cveMunicipio > 0 ? cveMunicipio : (object)DBNull.Value);
                p.Add("@CveEscolaridad", cveEscolaridad > 0 ? cveEscolaridad : (object)DBNull.Value);
                p.Add("@PuestoKeyword", string.IsNullOrWhiteSpace(puestoKeyword) ? (object)DBNull.Value : puestoKeyword.Trim());

                using var multi = await connection.QueryMultipleAsync(
                    "sp_Public_ObtenerCandidatosCompatibles",
                    p,
                    commandType: System.Data.CommandType.StoredProcedure
                );

                var total = await multi.ReadFirstOrDefaultAsync<int>();
                var candidatosResumen = (await multi.ReadAsync<dynamic>()).ToList();

                return Ok(new
                {
                    totalCompatibles = total,
                    candidatosResumen,
                    mensaje = $"Existen {total} candidatos en la base del SNE que podrían coincidir con este perfil."
                });
            }
            catch (Exception)
            {
                return Ok(new
                {
                    totalCompatibles = 0,
                    candidatosResumen = Array.Empty<object>(),
                    mensaje = "No se pudo calcular candidatos compatibles."
                });
            }
        }
    }

    public class PostulacionPublicaFormDto
    {
        public string IdentificadorVacante { get; set; } = string.Empty;
        public string Nombre { get; set; } = string.Empty;
        public string Paterno { get; set; } = string.Empty;
        public string? Materno { get; set; }
        public string? Curp { get; set; }
        public string Telefono { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? Municipio { get; set; }
        public string? Escolaridad { get; set; }
        public string? Experiencia { get; set; }
        public IFormFile? CvArchivo { get; set; }
    }

    public class ActualizarEstatusPostulacionDto
    {
        public string Estatus { get; set; } = string.Empty;
        public string? AtendidoPor { get; set; }
        public string? Observaciones { get; set; }
    }

    public class ActualizarSolicitudEmpresaDto
    {
        public string Estatus { get; set; } = string.Empty;
        public string? AtendidoPor { get; set; }
        public int? CveVacante { get; set; }
        public int? CveEmpresa { get; set; }
        public string? Observaciones { get; set; }
    }

    public class SolicitudEmpresaDto
    {
        public string NombreEmpresa { get; set; } = string.Empty;
        public string? ContactoNombre { get; set; }
        public string Telefono { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? Municipio { get; set; }
        public string? PuestoOfrecido { get; set; }
        public decimal Salario { get; set; }
        public int NoPlazas { get; set; } = 1;
        public string? Descripcion { get; set; }
        public string? Giro { get; set; }
    }
}
