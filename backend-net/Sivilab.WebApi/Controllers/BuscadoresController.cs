using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;
using Dapper;
using System.Data;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using Sivilab.WebApi.Services;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class BuscadoresController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly Sivilab.Core.Services.IBueIntegrationService _bueIntegrationService;

        public BuscadoresController(SivilabDbContext context, IServiceScopeFactory scopeFactory, Sivilab.Core.Services.IBueIntegrationService bueIntegrationService)
        {
            _context = context;
            _scopeFactory = scopeFactory;
            _bueIntegrationService = bueIntegrationService;
        }

        // Requests / DTOs
        public class CreateBuscadorPreRegistroRequest
        {
            public int? Id { get; set; }
            public string? Curp { get; set; }
            public string? Rfc { get; set; }
            public DateTime? Fechanac { get; set; }
            public decimal? CveSexo { get; set; }
            public decimal? CveEscolaridad { get; set; }
            public string? Email { get; set; }
            public string? Telefono { get; set; }
            public decimal? CveNacionalidad { get; set; }
            public int? CvePaisOrigen { get; set; }
            public int? CveSituacionMigratoria { get; set; }
            public string Nombre { get; set; } = null!;
            public string? Paterno { get; set; }
            public string? Materno { get; set; }
            public bool PublicarBUE { get; set; } = false;
        }

        public class UpdateProfileRequest
        {
            public string Nombre { get; set; } = null!;
            public string? Paterno { get; set; }
            public string? Materno { get; set; }
            public string? Telefono { get; set; }
            public string? Email { get; set; }
            public string? CveOcupacion { get; set; }
            public decimal? CveEscolaridad { get; set; }
            public float? Ingresomensual { get; set; }
            public decimal? CveEstado { get; set; }
            public decimal? CveMunicipio { get; set; }
            public string? Habilidades { get; set; }
            public List<int> HabilidadesIds { get; set; } = new List<int>();
            public List<string> Modalidades { get; set; } = new List<string>();

            // Nuevos campos
            public string? FolioSiisne { get; set; }
            public DateTime? Fechanac { get; set; }
            public int? Edad { get; set; }
            public string? NSS { get; set; }
            public string? ObservacionDiscapacidad { get; set; }
            public int? CveSexo { get; set; }
            public int? CveEdoCivil { get; set; }
            public int? CveNacionalidad { get; set; }
            public int? CvePaisOrigen { get; set; }
            public int? CveSituacionMigratoria { get; set; }
            public string? Direccion { get; set; }
            public string? Localizacion { get; set; }
            public string? Cp { get; set; }
            public int? CveLicenciaManejo { get; set; }
            public int? CveEscuela { get; set; }
            public bool PublicarBUE { get; set; }
            public int? CveCarreras { get; set; }
            public int? Constancia { get; set; }
            public string? Otrosestudios { get; set; }
            public int? Dependientes { get; set; }
            public int? Mayores { get; set; }
            public int? Menores { get; set; }
            public int? Capacitacion { get; set; }
            public int? Oficio { get; set; }
            public int? Recursos { get; set; }
            public int? Radio { get; set; }
            public int? Carteles { get; set; }
            public int? Periodico { get; set; }
            public int? TV { get; set; }
            public int? OtroMedio { get; set; }
            public int? CveTipoAE { get; set; }
            public int? CveGrupoAE { get; set; }
            public int? CvePerfilamiento { get; set; }
            public int? CveEstatusPerfilamiento { get; set; }
        }

        public class PostularRequest
        {
            public int VacanteId { get; set; }
        }

        [HttpGet("profile")]
        public async Task<IActionResult> GetProfile([FromQuery] int? seekerId = null)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized();
            }

            int targetSeekerId = 0;

            if (userTypeClaim == "BUSCADOR")
            {
                if (!int.TryParse(userIdClaim, out targetSeekerId))
                {
                    return NotFound(new { error = "Buscador no encontrado." });
                }
            }
            else
            {
                // Internal users can query other profiles
                if (!seekerId.HasValue)
                {
                    return BadRequest(new { error = "El id del buscador es requerido para usuarios internos." });
                }
                targetSeekerId = seekerId.Value;
            }

            var seeker = await _context.Solicitantes
                .Include(s => s.SolicitudHabilidades)
                .Include(s => s.SolicitudModalidades)
                .FirstOrDefaultAsync(s => s.CveSolicitante == targetSeekerId);

            if (seeker == null)
            {
                return NotFound(new { error = "Perfil de buscador no encontrado en el sistema." });
            }

            // Look up catalog descriptions
            string ocupacionDesc = "Sin Ocupación Registrada";
            if (!string.IsNullOrEmpty(seeker.CveOcupacion) && decimal.TryParse(seeker.CveOcupacion, out decimal cveOcupDec))
            {
                var ocup = await _context.DetalleClasificacionOcupacion.FirstOrDefaultAsync(o => o.CveDetalleClasificacion == cveOcupDec);
                if (ocup != null && !string.IsNullOrEmpty(ocup.Descripcion))
                {
                    ocupacionDesc = ocup.Descripcion;
                }
            }

            string escolaridadDesc = "Sin Escolaridad Registrada";
            if (seeker.CveEscolaridad.HasValue)
            {
                short escKey = (short)seeker.CveEscolaridad.Value;
                var esc = await _context.CatEscolaridades.FirstOrDefaultAsync(e => e.CveEscolaridad == escKey);
                if (esc != null && !string.IsNullOrEmpty(esc.Descripcion))
                {
                    escolaridadDesc = esc.Descripcion;
                }
            }

            string rawCpStr = seeker.Cp?.ToString()?.Trim() ?? "";
            string paddedCpStr = rawCpStr.PadLeft(5, '0');

            // 1. Extraer claves de Estado y Municipio desde c_CP según el Código Postal (seeker.Cp)
            string cpStateCode = "";
            string cpMunCode = "";
            if (!string.IsNullOrEmpty(rawCpStr))
            {
                var cpRec = await _context.CPs.FirstOrDefaultAsync(c => c.c_CPVal == rawCpStr || 
                                                                         c.c_CPVal == paddedCpStr || 
                                                                         (c.c_CPVal != null && c.c_CPVal.Trim() == rawCpStr));
                if (cpRec != null)
                {
                    cpStateCode = cpRec.c_EstadoVal?.Trim() ?? "";
                    cpMunCode = cpRec.c_MunicipioVal?.Trim() ?? "";
                }
            }

            // 2. Extraer Estado desde c_Estado (priorizando la clave derivada del CP)
            string estadoNombre = "";
            string stateSearch = !string.IsNullOrEmpty(cpStateCode) ? cpStateCode : (seeker.CveEstado.HasValue ? seeker.CveEstado.Value.ToString() : "");
            if (!string.IsNullOrEmpty(stateSearch))
            {
                int.TryParse(stateSearch, out int stId);
                string paddedSt = stateSearch.PadLeft(2, '0');
                var est = await _context.Estados.FirstOrDefaultAsync(e => e.c_EstadoVal == stateSearch || 
                                                                           e.c_EstadoVal == paddedSt || 
                                                                           e.Id == stId || 
                                                                           (e.c_EstadoVal != null && e.c_EstadoVal.Trim() == stateSearch));
                if (est != null && !string.IsNullOrEmpty(est.Descripcion))
                {
                    estadoNombre = est.Descripcion;
                }
            }

            // 3. Extraer Municipio desde c_Municipio (priorizando la clave derivada del CP)
            string municipioNombre = "";
            string munSearch = !string.IsNullOrEmpty(cpMunCode) ? cpMunCode : (seeker.CveMunicipio.HasValue ? seeker.CveMunicipio.Value.ToString() : "");
            if (!string.IsNullOrEmpty(munSearch))
            {
                int.TryParse(munSearch, out int munId);
                string paddedMun = munSearch.PadLeft(3, '0');
                var mun = await _context.Municipios.FirstOrDefaultAsync(m => (m.c_MunicipioVal == munSearch || m.c_MunicipioVal == paddedMun || m.Id == munId || (m.c_MunicipioVal != null && m.c_MunicipioVal.Trim() == munSearch)) &&
                                                                             (string.IsNullOrEmpty(stateSearch) || m.c_EstadoVal == stateSearch || m.c_EstadoVal == stateSearch.PadLeft(2, '0')));
                if (mun == null)
                {
                    mun = await _context.Municipios.FirstOrDefaultAsync(m => m.c_MunicipioVal == munSearch || m.c_MunicipioVal == paddedMun || m.Id == munId);
                }

                if (mun != null && !string.IsNullOrEmpty(mun.Descripcion))
                {
                    municipioNombre = mun.Descripcion;
                }
            }

            // 4. Extraer Colonia desde Localizacion guardada o desde c_Colonia según el CP
            string coloniaNombre = "";
            if (!string.IsNullOrWhiteSpace(seeker.Localizacion))
            {
                coloniaNombre = seeker.Localizacion.Trim();
            }
            else if (!string.IsNullOrEmpty(rawCpStr))
            {
                var col = await _context.Colonias.FirstOrDefaultAsync(c => c.c_CodigoPostalVal == rawCpStr || 
                                                                           c.c_CodigoPostalVal == paddedCpStr || 
                                                                           (c.c_CodigoPostalVal != null && c.c_CodigoPostalVal.Trim() == rawCpStr));
                if (col != null && !string.IsNullOrEmpty(col.Nombre))
                {
                    coloniaNombre = col.Nombre;
                }
            }

            // Get active Solicitud (if any)
            var activeSolicitud = await _context.Solicitudes
                .Where(sol => sol.CveSolicitante == targetSeekerId && sol.Estatus == 1)
                .OrderByDescending(sol => sol.FechaSolicitud)
                .ThenByDescending(sol => sol.CveSolicitud)
                .FirstOrDefaultAsync();

            // Determinar si el candidato proviene de BUET (incorporado desde el buzón)
            bool origenBuet = false;
            try
            {
                var folioTrim = (seeker.FolioSiisne ?? "").Trim();
                var curpTrim = (seeker.Curp ?? "").Trim();
                if (!string.IsNullOrEmpty(folioTrim) || !string.IsNullOrEmpty(curpTrim))
                {
                    var matchCount = await _context.Database
                        .SqlQueryRaw<int>(
                            @"SELECT COUNT(1) AS Value FROM Bue_Solicitantes_Pendientes
                              WHERE Estatus = 'Incorporado'
                                AND ((@p0 <> '' AND CAST(IdBue AS VARCHAR(50)) = @p0)
                                     OR (@p1 <> '' AND UPPER(LTRIM(RTRIM(CURP))) = UPPER(@p1)))",
                            folioTrim, curpTrim)
                        .FirstOrDefaultAsync();
                    origenBuet = matchCount > 0;
                }
            }
            catch { }

            return Ok(new
            {
                id = seeker.CveSolicitante,
                nombre = seeker.Nombre,
                paterno = seeker.Paterno,
                materno = seeker.Materno,
                curp = seeker.Curp,
                email = seeker.Email,
                telefono = seeker.Telefono,
                folio = seeker.Folio,
                cveOcupacion = seeker.CveOcupacion,
                cveEscolaridad = seeker.CveEscolaridad,
                ingresomensual = seeker.Ingresomensual,
                cveEstado = seeker.CveEstado,
                cveMunicipio = seeker.CveMunicipio,
                habilidades = seeker.Habilidades,
                ocupacionPrincipal = new { descripcion = ocupacionDesc },
                escolaridad = new { descripcion = escolaridadDesc },
                estado = new { id = seeker.CveEstado, nombre = estadoNombre },
                municipio = new { id = seeker.CveMunicipio, nombre = municipioNombre },
                colonia = new { nombre = coloniaNombre },
                habilidadesIds = seeker.SolicitudHabilidades.Select(h => h.IdHabilidad).ToList(),
                modalidades = seeker.SolicitudModalidades.Select(m => m.Modalidad).ToList(),
                estatus = seeker.Estatus,

                // New fields
                noCandidato = seeker.NoCandidato ?? "",
                folioSiisne = seeker.FolioSiisne,
                fechanac = seeker.Fechanac,
                edad = seeker.Edad,
                nss = seeker.NSS,
                observacionDiscapacidad = seeker.ObservacionDiscapacidad,
                cveSexo = seeker.CveSexo,
                cveEdoCivil = seeker.CveEdoCivil,
                cveNacionalidad = seeker.CveNacionalidad,
                cvePaisOrigen = seeker.CvePaisOrigen,
                cveSituacionMigratoria = seeker.CveSituacionMigratoria,
                direccion = seeker.Direccion,
                localizacion = seeker.Localizacion,
                cp = seeker.Cp?.ToString(),
                cveLicenciaManejo = seeker.CveLicenciaManejo,
                cveEscuela = seeker.CveEscuela,
                cveCarreras = seeker.CveCarreras,
                constancia = seeker.Constancia,
                otrosestudios = seeker.Otrosestudios,
                dependientes = seeker.Dependientes,
                mayores = seeker.Mayores,
                menores = seeker.Menores,
                capacitacion = seeker.Capacitacion,
                oficio = seeker.Oficio,
                recursos = seeker.Recursos,
                radio = seeker.Radio,
                carteles = seeker.Carteles,
                periodico = seeker.Periodico,
                tv = seeker.TV,
                otroMedio = seeker.OtroMedio,
                cveTipoAE = seeker.CveTipoAE,
                cveGrupoAE = seeker.CveGrupoAE,
                cvePerfilamiento = seeker.CvePerfilamiento,
                cveEstatusPerfilamiento = seeker.CveEstatusPerfilamiento,
                publicarBUE = seeker.PublicarBUE,
                origenBuet,
                
                lat = GeoLocationService.GetCoordinates((int?)seeker.CveMunicipio, municipioNombre).Lat,
                lng = GeoLocationService.GetCoordinates((int?)seeker.CveMunicipio, municipioNombre).Lng,

                // Active Solicitud fields
                solPuestoSol = activeSolicitud?.PuestoSol,
                solConocimiento = activeSolicitud?.ConocimientoyHabilidades,
                solSalario = activeSolicitud?.Salario,
                solFechaDisponible = activeSolicitud?.FechaDisponible?.ToString("yyyy-MM-dd"),
                solViajar = activeSolicitud?.Viajar ?? 0,
                solRadicar = activeSolicitud?.Radicar ?? 0,
                solTipoEmp = activeSolicitud?.CveTipoEmp,
                solTurno = activeSolicitud?.CveTurno,
                solExperiencia = activeSolicitud?.CveExperiencia,
                solCveClasificacionOcupacion = activeSolicitud?.CveClasificacionOcupacion,
                solCveOcupacion = activeSolicitud?.CveOcupacion
            });
        }

        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim) || userTypeClaim != "BUSCADOR")
            {
                return Unauthorized(new { error = "Solo buscadores autorizados pueden actualizar su perfil." });
            }

            if (!int.TryParse(userIdClaim, out int seekerId))
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }
            var seeker = await _context.Solicitantes
                .Include(s => s.SolicitudHabilidades)
                .Include(s => s.SolicitudModalidades)
                .FirstOrDefaultAsync(s => s.CveSolicitante == seekerId);

            if (seeker == null)
            {
                return NotFound(new { error = "Perfil de buscador no encontrado en el sistema." });
            }

            seeker.Nombre = request.Nombre;
            seeker.Paterno = request.Paterno;
            seeker.Materno = request.Materno;
            seeker.Telefono = request.Telefono;
            seeker.Email = request.Email;
            seeker.CveOcupacion = request.CveOcupacion;
            seeker.CveEscolaridad = request.CveEscolaridad;
            seeker.Ingresomensual = request.Ingresomensual;
            seeker.CveEstado = request.CveEstado;
            seeker.CveMunicipio = request.CveMunicipio;
            seeker.Habilidades = request.Habilidades;

            // Mapping new fields
            seeker.FolioSiisne = request.FolioSiisne;
            seeker.Fechanac = request.Fechanac;
            seeker.Edad = request.Edad;
            seeker.NSS = request.NSS;
            seeker.ObservacionDiscapacidad = request.ObservacionDiscapacidad;
            seeker.CveSexo = request.CveSexo;
            seeker.CveEdoCivil = request.CveEdoCivil;
            seeker.CveNacionalidad = request.CveNacionalidad;
            seeker.CvePaisOrigen = request.CvePaisOrigen;
            seeker.CveSituacionMigratoria = request.CveSituacionMigratoria;
            seeker.Direccion = request.Direccion;
            seeker.Localizacion = request.Localizacion;
            seeker.Cp = decimal.TryParse(request.Cp, out var cp1) ? cp1 : (decimal?)null;
            seeker.CveLicenciaManejo = request.CveLicenciaManejo;
            seeker.CveEscuela = request.CveEscolaridad < 5 ? null : (request.CveEscuela == 0 ? null : request.CveEscuela);
            seeker.CveCarreras = request.CveEscolaridad < 5 ? null : (request.CveCarreras == 0 ? null : request.CveCarreras);
            seeker.Constancia = (short?)request.Constancia;
            seeker.Otrosestudios = request.Otrosestudios;
            seeker.Dependientes = request.Dependientes;
            seeker.Mayores = request.Mayores;
            seeker.Menores = request.Menores;
            seeker.Capacitacion = (short?)request.Capacitacion;
            seeker.Oficio = (short?)request.Oficio;
            seeker.Recursos = (short?)request.Recursos;
            seeker.Radio = (short?)request.Radio;
            seeker.Carteles = (short?)request.Carteles;
            seeker.Periodico = (short?)request.Periodico;
            seeker.TV = (short?)request.TV;
            seeker.OtroMedio = (short?)request.OtroMedio;
            seeker.CveTipoAE = request.CveTipoAE;
            seeker.CveGrupoAE = request.CveGrupoAE;
            seeker.CvePerfilamiento = request.CvePerfilamiento;
            seeker.CveEstatusPerfilamiento = request.CveEstatusPerfilamiento;

            // Clear and rebuild skills
            _context.SolicitudHabilidades.RemoveRange(seeker.SolicitudHabilidades);
            foreach (var habId in request.HabilidadesIds)
            {
                _context.SolicitudHabilidades.Add(new SolicitudHabilidad
                {
                    IdSolicitud = seekerId,
                    IdHabilidad = habId
                });
            }

            // Clear and rebuild modalities
            _context.SolicitudModalidades.RemoveRange(seeker.SolicitudModalidades);
            foreach (var mod in request.Modalidades)
            {
                _context.SolicitudModalidades.Add(new SolicitudModalidad
                {
                    IdSolicitud = seekerId,
                    Modalidad = mod
                });
            }

            seeker.PublicarBUE = request.PublicarBUE;
            await _context.SaveChangesAsync();

            if (seeker.PublicarBUE)
            {
                _ = _bueIntegrationService.RegistrarSolicitanteEnBuzonAsync(seeker);
                _ = _bueIntegrationService.PublicarSolicitanteAsync(seeker);
            }


            // Trigger non-blocking score recalculation in background worker thread
            TriggerBackgroundScoreRecalculation(seekerId, request.HabilidadesIds ?? new List<int>(), request.Modalidades ?? new List<string>());

            return Ok(new { message = "Perfil actualizado exitosamente." });
        }

        [AllowAnonymous]
        [HttpGet("curp/{curp}")]
        public async Task<IActionResult> GetBuscadorByCurp(string curp)
        {
            if (string.IsNullOrWhiteSpace(curp))
                return BadRequest("La CURP es requerida.");

            using var connection = new SqlConnection(_context.Database.GetDbConnection().ConnectionString);
            var parameters = new Dapper.DynamicParameters();
            parameters.Add("@Curp", curp);

            var result = await connection.QueryFirstOrDefaultAsync<dynamic>("sp_GetSolicitanteByCurp", parameters, commandType: System.Data.CommandType.StoredProcedure);

            if (result == null)
            {
                return NotFound(new { message = "CURP no encontrada." });
            }

            return Ok(result);
        }

        [AllowAnonymous]
        [HttpPost("preregistro")]
        public async Task<IActionResult> CreatePreRegistro([FromBody] CreateBuscadorPreRegistroRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Nombre))
                return BadRequest("El nombre es requerido.");

            using var connection = new SqlConnection(_context.Database.GetDbConnection().ConnectionString);
            var parameters = new Dapper.DynamicParameters();
            parameters.Add("@Curp", request.Curp);
            parameters.Add("@Paterno", request.Paterno);
            parameters.Add("@Materno", request.Materno);
            parameters.Add("@Nombre", request.Nombre);
            parameters.Add("@CveNacionalidad", request.CveNacionalidad);
            parameters.Add("@CvePaisOrigen", request.CvePaisOrigen);
            parameters.Add("@CveSituacionMigratoria", request.CveSituacionMigratoria);
            parameters.Add("@Fechanac", request.Fechanac);
            parameters.Add("@Rfc", request.Rfc);
            parameters.Add("@CveSexo", request.CveSexo);
            parameters.Add("@CveEscolaridad", request.CveEscolaridad);
            parameters.Add("@Email", request.Email);
            parameters.Add("@Telefono", request.Telefono);
            
            if (request.Id.HasValue && request.Id.Value > 0)
            {
                parameters.Add("@CveSolicitante", request.Id.Value);
                await connection.ExecuteAsync("sp_UpdateSolicitantePreRegistro", parameters, commandType: System.Data.CommandType.StoredProcedure);
                
                if (request.PublicarBUE)
                {
                    var seeker = await _context.Solicitantes.FindAsync(request.Id.Value);
                    if (seeker != null)
                    {
                        seeker.PublicarBUE = true;
                        await _context.SaveChangesAsync();
                        _ = _bueIntegrationService.RegistrarSolicitanteEnBuzonAsync(seeker);
                        _ = _bueIntegrationService.PublicarSolicitanteAsync(seeker);
                    }
                }

                return Ok(new { success = true, id = request.Id.Value, message = "Candidato actualizado correctamente." });
            }
            else
            {
                parameters.Add("@Folio", null); // Opcional, podría generarse
                parameters.Add("@NewId", dbType: System.Data.DbType.Int32, direction: System.Data.ParameterDirection.Output);
                await connection.ExecuteAsync("sp_InsertSolicitantePreRegistro", parameters, commandType: System.Data.CommandType.StoredProcedure);
                int newId = parameters.Get<int>("@NewId");

                if (request.PublicarBUE)
                {
                    var seeker = await _context.Solicitantes.FindAsync(newId);
                    if (seeker != null)
                    {
                        seeker.PublicarBUE = true;
                        await _context.SaveChangesAsync();
                        _ = _bueIntegrationService.RegistrarSolicitanteEnBuzonAsync(seeker);
                        _ = _bueIntegrationService.PublicarSolicitanteAsync(seeker);
                    }
                }

                return Ok(new { success = true, id = newId, message = "Candidato registrado correctamente." });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateBuscador(int id, [FromBody] UpdateProfileRequest request)
        {
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            bool isInternalUser = userTypeClaim == "INTERNAL" || userTypeClaim == "ADMIN" || userTypeClaim == "CONSEJERO" || userTypeClaim == "ADMINISTRADOR";
            bool isSelfCandidate = false;

            if (userTypeClaim == "BUSCADOR" && !string.IsNullOrEmpty(userIdClaim))
            {
                if (int.TryParse(userIdClaim, out var userId))
                {
                    var usuario = await _context.UsuariosActivos.FirstOrDefaultAsync(u => u.Id == userId && u.UserType == "BUSCADOR");
                    if (usuario != null && usuario.Id == id)
                    {
                        isSelfCandidate = true;
                    }
                }
            }

            if (!isInternalUser && !isSelfCandidate)
            {
                return Unauthorized(new { error = "No tiene permisos para editar el perfil del buscador." });
            }

            var seeker = await _context.Solicitantes
                .Include(s => s.SolicitudHabilidades)
                .Include(s => s.SolicitudModalidades)
                .FirstOrDefaultAsync(s => s.CveSolicitante == id);

            if (seeker == null)
            {
                return NotFound(new { error = "Perfil de buscador no encontrado en el sistema." });
            }

            seeker.Nombre = request.Nombre;
            seeker.Paterno = request.Paterno;
            seeker.Materno = request.Materno;
            seeker.Telefono = request.Telefono;
            seeker.Email = request.Email;
            seeker.CveOcupacion = request.CveOcupacion;
            seeker.CveEscolaridad = request.CveEscolaridad;
            seeker.Ingresomensual = request.Ingresomensual;
            seeker.CveEstado = request.CveEstado;
            seeker.CveMunicipio = request.CveMunicipio;
            seeker.Habilidades = request.Habilidades;

            // Mapping new fields
            seeker.FolioSiisne = request.FolioSiisne;
            seeker.Fechanac = request.Fechanac;
            seeker.Edad = request.Edad;
            seeker.NSS = request.NSS;
            seeker.ObservacionDiscapacidad = request.ObservacionDiscapacidad;
            seeker.CveSexo = request.CveSexo;
            seeker.CveEdoCivil = request.CveEdoCivil;
            seeker.CveNacionalidad = request.CveNacionalidad;
            seeker.CvePaisOrigen = request.CvePaisOrigen;
            seeker.CveSituacionMigratoria = request.CveSituacionMigratoria;
            seeker.Direccion = request.Direccion;
            seeker.Localizacion = request.Localizacion;
            seeker.Cp = decimal.TryParse(request.Cp, out var cp2) ? cp2 : (decimal?)null;
            seeker.CveLicenciaManejo = request.CveLicenciaManejo;
            seeker.CveEscuela = request.CveEscolaridad < 5 ? null : (request.CveEscuela == 0 ? null : request.CveEscuela);
            seeker.CveCarreras = request.CveEscolaridad < 5 ? null : (request.CveCarreras == 0 ? null : request.CveCarreras);
            seeker.Constancia = (short?)request.Constancia;
            seeker.Otrosestudios = request.Otrosestudios;
            seeker.Dependientes = request.Dependientes;
            seeker.Mayores = request.Mayores;
            seeker.Menores = request.Menores;
            seeker.Capacitacion = (short?)request.Capacitacion;
            seeker.Oficio = (short?)request.Oficio;
            seeker.Recursos = (short?)request.Recursos;
            seeker.Radio = (short?)request.Radio;
            seeker.Carteles = (short?)request.Carteles;
            seeker.Periodico = (short?)request.Periodico;
            seeker.TV = (short?)request.TV;
            seeker.OtroMedio = (short?)request.OtroMedio;
            seeker.CveTipoAE = request.CveTipoAE;
            seeker.CveGrupoAE = request.CveGrupoAE;
            seeker.CvePerfilamiento = request.CvePerfilamiento;
            seeker.CveEstatusPerfilamiento = request.CveEstatusPerfilamiento;

            // Clear and rebuild skills
            _context.SolicitudHabilidades.RemoveRange(seeker.SolicitudHabilidades);
            if (request.HabilidadesIds != null)
            {
                foreach (var habId in request.HabilidadesIds)
                {
                    _context.SolicitudHabilidades.Add(new SolicitudHabilidad
                    {
                        IdSolicitud = id,
                        IdHabilidad = habId
                    });
                }
            }
            // Clear and rebuild modalities
            _context.SolicitudModalidades.RemoveRange(seeker.SolicitudModalidades);
            if (request.Modalidades != null)
            {
                foreach (var mod in request.Modalidades)
                {
                    _context.SolicitudModalidades.Add(new SolicitudModalidad
                    {
                        IdSolicitud = id,
                        Modalidad = mod
                    });
                }
            }

            seeker.PublicarBUE = request.PublicarBUE;
            await _context.SaveChangesAsync();

            if (seeker.PublicarBUE)
            {
                _ = _bueIntegrationService.RegistrarSolicitanteEnBuzonAsync(seeker);
                _ = _bueIntegrationService.PublicarSolicitanteAsync(seeker);
            }

            // Trigger non-blocking score recalculation in background worker thread
            TriggerBackgroundScoreRecalculation(id, request.HabilidadesIds ?? new List<int>(), request.Modalidades ?? new List<string>());

            return Ok(new { message = "Perfil de buscador actualizado exitosamente por el gestor." });
        }

        public class CreateSolicitudRequest
        {
            public string? PuestoSol { get; set; }
            public string? ConocimientoyHabilidades { get; set; }
            public decimal? Salario { get; set; }
            public int? Viajar { get; set; }
            public int? Radicar { get; set; }
            public int? CveTipoEmp { get; set; }
            public int? CveTurno { get; set; }
            public int? CveExperiencia { get; set; }
            public int? CveClasificacionOcupacion { get; set; }
            public int? CveOcupacion { get; set; }
            public DateTime? FechaDisponible { get; set; }
            public bool? PublicarBUE { get; set; }
        }

        [HttpPost("{id}/solicitudes")]
        public async Task<IActionResult> CreateSolicitud(int id, [FromBody] CreateSolicitudRequest request)
        {
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            var userNameClaim = User.FindFirst(ClaimTypes.Name)?.Value ?? "SYSTEM";
            
            var seeker = await _context.Solicitantes.FindAsync(id);
            if (seeker == null)
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }

            // 1. Cerrar solicitudes previas activas (Estatus = 1)
            var activeSolicitudes = await _context.Solicitudes
                .Where(s => s.CveSolicitante == id && s.Estatus == 1)
                .ToListAsync();

            foreach (var sol in activeSolicitudes)
            {
                sol.Estatus = 2; // Cerrada
                sol.FechaCierre = DateTime.Now;
                sol.NotasCierre = "Cerrada por generación de nueva solicitud";
            }

            // 2. Crear nueva solicitud vigente
            var nuevaSolicitud = new Solicitud
            {
                CveSolicitante = id,
                FechaSolicitud = DateTime.Today,
                FechaRegistro = DateTime.Today,
                PuestoSol = request.PuestoSol,
                ConocimientoyHabilidades = request.ConocimientoyHabilidades,
                Salario = request.Salario,
                Viajar = request.Viajar.HasValue ? (short?)request.Viajar.Value : null,
                Radicar = request.Radicar.HasValue ? (short?)request.Radicar.Value : null,
                CveTipoEmp = request.CveTipoEmp,
                CveTurno = request.CveTurno,
                CveExperiencia = request.CveExperiencia,
                CveClasificacionOcupacion = request.CveClasificacionOcupacion,
                CveOcupacion = request.CveOcupacion,
                FechaDisponible = request.FechaDisponible,
                Estatus = 1, // Vigente
                user_name = userNameClaim
            };

            _context.Solicitudes.Add(nuevaSolicitud);
            if (request.PublicarBUE.HasValue)
            {
                seeker.PublicarBUE = request.PublicarBUE.Value;
                if (seeker.PublicarBUE)
                {
                    _ = _bueIntegrationService.RegistrarSolicitanteEnBuzonAsync(seeker);
                    _ = _bueIntegrationService.PublicarSolicitanteAsync(seeker);
                }
            }
            await _context.SaveChangesAsync();

            return Ok(new { message = "Solicitud generada exitosamente.", idSolicitud = nuevaSolicitud.CveSolicitud });
        }

        [HttpGet("{id}/solicitudes")]
        public async Task<IActionResult> GetSolicitudes(int id)
        {
            var solicitudes = await _context.Solicitudes
                .Where(s => s.CveSolicitante == id)
                .OrderByDescending(s => s.FechaSolicitud)
                .ThenByDescending(s => s.CveSolicitud)
                .ToListAsync();

            var ocupacionesIds = solicitudes.Where(s => s.CveOcupacion.HasValue).Select(s => (int)s.CveOcupacion!.Value).Distinct().ToList();
            var ocupacionesDict = await _context.DetalleClasificacionOcupacion
                .Where(o => ocupacionesIds.Contains(o.CveDetalleClasificacion))
                .ToDictionaryAsync(o => o.CveDetalleClasificacion, o => o.Descripcion);

            var seeker = await _context.Solicitantes.AsNoTracking().FirstOrDefaultAsync(s => s.CveSolicitante == id);
            var publicarBUE = seeker?.PublicarBUE ?? false;

            foreach (var sol in solicitudes)
            {
                sol.PublicarBUE = publicarBUE;
                if (sol.CveOcupacion.HasValue && ocupacionesDict.TryGetValue((int)sol.CveOcupacion.Value, out var desc))
                {
                    sol.OcupacionDesc = desc;
                }
            }

            return Ok(solicitudes);
        }

        public class CloseSolicitudRequest
        {
            public string? NotasCierre { get; set; }
        }

        [HttpPut("{id}/solicitudes/{cveSolicitud}")]
        public async Task<IActionResult> UpdateSolicitud(int id, int cveSolicitud, [FromBody] CreateSolicitudRequest request)
        {
            var sol = await _context.Solicitudes
                .FirstOrDefaultAsync(s => s.CveSolicitante == id && s.CveSolicitud == cveSolicitud);

            if (sol == null)
            {
                return NotFound(new { error = "Solicitud no encontrada." });
            }

            sol.PuestoSol = request.PuestoSol;
            sol.ConocimientoyHabilidades = request.ConocimientoyHabilidades;
            sol.Salario = request.Salario;
            sol.Viajar = request.Viajar.HasValue ? (short?)request.Viajar.Value : null;
            sol.Radicar = request.Radicar.HasValue ? (short?)request.Radicar.Value : null;
            sol.CveTipoEmp = request.CveTipoEmp;
            sol.CveTurno = request.CveTurno;
            sol.CveExperiencia = request.CveExperiencia;
            sol.CveClasificacionOcupacion = request.CveClasificacionOcupacion;
            sol.CveOcupacion = request.CveOcupacion;
            sol.FechaDisponible = request.FechaDisponible;

            if (request.PublicarBUE.HasValue)
            {
                var seeker = await _context.Solicitantes.FindAsync(id);
                if (seeker != null)
                {
                    seeker.PublicarBUE = request.PublicarBUE.Value;
                    if (seeker.PublicarBUE)
                    {
                        _ = _bueIntegrationService.RegistrarSolicitanteEnBuzonAsync(seeker);
                        _ = _bueIntegrationService.PublicarSolicitanteAsync(seeker);
                    }
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Solicitud actualizada exitosamente.", solicitud = sol });
        }

        [HttpPut("{id}/solicitudes/{cveSolicitud}/cerrar")]
        public async Task<IActionResult> CloseSolicitud(int id, int cveSolicitud, [FromBody] CloseSolicitudRequest? request)
        {
            var sol = await _context.Solicitudes
                .FirstOrDefaultAsync(s => s.CveSolicitante == id && s.CveSolicitud == cveSolicitud);

            if (sol == null)
            {
                return NotFound(new { error = "Solicitud no encontrada." });
            }

            sol.Estatus = 2; // Cerrada/Inactiva
            sol.FechaCierre = DateTime.Now;
            sol.NotasCierre = request?.NotasCierre ?? "Cerrada manualmente por el gestor";

            await _context.SaveChangesAsync();
            return Ok(new { message = "Solicitud cerrada/desactivada correctamente." });
        }

        private static readonly System.Collections.Concurrent.ConcurrentDictionary<int, List<SolicitanteExperiencia>> _experienciasStore 
            = new System.Collections.Concurrent.ConcurrentDictionary<int, List<SolicitanteExperiencia>>();

        public class CreateExperienciaRequest
        {
            public int? CveSolicitud { get; set; }
            public string PuestoAnterior { get; set; } = string.Empty;
            public string? Empresa { get; set; }
            public int CveExperiencia { get; set; } = 1;
            public string? ConocimientosYFunciones { get; set; }
            public string? Periodo { get; set; }
            public bool EsActivoEnSolicitud { get; set; } = false;
        }

        [HttpGet("{id}/experiencias")]
        public async Task<IActionResult> GetExperiencias(int id)
        {
            if (!_experienciasStore.TryGetValue(id, out var list))
            {
                list = new List<SolicitanteExperiencia>();

                try
                {
                    var dbSol = await _context.Solicitudes
                        .Where(s => s.CveSolicitante == id && !string.IsNullOrEmpty(s.PuestoSol))
                        .OrderByDescending(s => s.FechaSolicitud)
                        .Take(5)
                        .ToListAsync();

                    int seedId = 1;
                    foreach (var s in dbSol)
                    {
                        list.Add(new SolicitanteExperiencia
                        {
                            Id = seedId++,
                            CveSolicitante = id,
                            CveSolicitud = s.CveSolicitud,
                            PuestoAnterior = s.PuestoSol ?? "Sin puesto",
                            Empresa = "Perfil / Histórico",
                            CveExperiencia = s.CveExperiencia ?? 1,
                            ConocimientosYFunciones = s.ConocimientoyHabilidades,
                            Periodo = s.FechaSolicitud?.ToString("yyyy") ?? "",
                            EsActivoEnSolicitud = (s.Estatus == 1),
                            FechaRegistro = s.FechaSolicitud ?? DateTime.Now
                        });
                    }
                    _experienciasStore[id] = list;
                }
                catch { }
            }

            var sorted = list
                .OrderByDescending(e => e.EsActivoEnSolicitud)
                .ThenByDescending(e => e.FechaRegistro)
                .ToList();

            return Ok(sorted);
        }

        [HttpPost("{id}/experiencias")]
        public async Task<IActionResult> CreateExperiencia(int id, [FromBody] CreateExperienciaRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.PuestoAnterior))
            {
                return BadRequest(new { error = "El puesto anterior es obligatorio." });
            }

            var seeker = await _context.Solicitantes.FindAsync(id);
            if (seeker == null)
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }

            var list = _experienciasStore.GetOrAdd(id, _ => new List<SolicitanteExperiencia>());

            if (request.EsActivoEnSolicitud)
            {
                foreach (var exp in list)
                {
                    exp.EsActivoEnSolicitud = false;
                }
            }

            var nextId = list.Count > 0 ? list.Max(e => e.Id) + 1 : 1;

            var nuevaExp = new SolicitanteExperiencia
            {
                Id = nextId,
                CveSolicitante = id,
                CveSolicitud = request.CveSolicitud,
                PuestoAnterior = request.PuestoAnterior.Trim(),
                Empresa = request.Empresa?.Trim(),
                CveExperiencia = request.CveExperiencia,
                ConocimientosYFunciones = request.ConocimientosYFunciones,
                Periodo = request.Periodo,
                EsActivoEnSolicitud = request.EsActivoEnSolicitud,
                FechaRegistro = DateTime.Now
            };

            list.Insert(0, nuevaExp);

            // Si es activa en la solicitud, actualizar la solicitud vigente en la base de datos
            if (request.EsActivoEnSolicitud)
            {
                var activeSol = await _context.Solicitudes
                    .FirstOrDefaultAsync(s => s.CveSolicitante == id && s.Estatus == 1);

                if (activeSol != null)
                {
                    activeSol.PuestoSol = nuevaExp.PuestoAnterior;
                    if (!string.IsNullOrWhiteSpace(nuevaExp.ConocimientosYFunciones))
                    {
                        activeSol.ConocimientoyHabilidades = nuevaExp.ConocimientosYFunciones;
                    }
                    activeSol.CveExperiencia = nuevaExp.CveExperiencia;
                    await _context.SaveChangesAsync();
                }
            }

            return Ok(new { message = "Experiencia laboral registrada correctamente.", experiencia = nuevaExp });
        }

        [HttpPut("{id}/experiencias/{expId}/activar")]
        public async Task<IActionResult> ActivarExperiencia(int id, int expId)
        {
            if (!_experienciasStore.TryGetValue(id, out var list))
            {
                return NotFound(new { error = "No se encontraron experiencias para este buscador." });
            }

            var target = list.FirstOrDefault(e => e.Id == expId);
            if (target == null)
            {
                return NotFound(new { error = "Registro de experiencia laboral no encontrado." });
            }

            foreach (var item in list)
            {
                item.EsActivoEnSolicitud = (item.Id == expId);
            }

            // Actualizar la solicitud activa en base de datos
            var activeSol = await _context.Solicitudes
                .FirstOrDefaultAsync(s => s.CveSolicitante == id && s.Estatus == 1);

            if (activeSol != null)
            {
                activeSol.PuestoSol = target.PuestoAnterior;
                if (!string.IsNullOrWhiteSpace(target.ConocimientosYFunciones))
                {
                    activeSol.ConocimientoyHabilidades = target.ConocimientosYFunciones;
                }
                activeSol.CveExperiencia = target.CveExperiencia;
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = "Experiencia laboral activada y vinculada a la solicitud actual.", experiencia = target });
        }

        [HttpDelete("{id}/experiencias/{expId}")]
        public IActionResult DeleteExperiencia(int id, int expId)
        {
            if (_experienciasStore.TryGetValue(id, out var list))
            {
                list.RemoveAll(e => e.Id == expId);
            }
            return Ok(new { message = "Registro de experiencia eliminado exitosamente." });
        }

        [HttpGet("recommended")]
        public async Task<IActionResult> GetRecommendedJobs()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim) || userTypeClaim != "BUSCADOR")
            {
                return Unauthorized(new { error = "Solo buscadores autorizados pueden ver recomendaciones." });
            }

            if (!int.TryParse(userIdClaim, out int seekerId))
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }
            var seeker = await _context.Solicitantes
                .Include(s => s.SolicitudHabilidades)
                .Include(s => s.SolicitudModalidades)
                .FirstOrDefaultAsync(s => s.CveSolicitante == seekerId);

            if (seeker == null)
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }

            var activeSolicitud = await _context.Solicitudes
                .Where(sol => sol.CveSolicitante == seekerId && sol.Estatus == 1)
                .OrderByDescending(sol => sol.FechaSolicitud)
                .ThenByDescending(sol => sol.CveSolicitud)
                .FirstOrDefaultAsync();

            // Evaluamos en tiempo real ya que MatchingScores no existe en DB y causa 500
            var today = DateTime.Today;
            var activeVacancies = await _context.Vacantes
                .Include(v => v.Empresa)
                .Where(v => v.Estatus == 1 && (v.Vigencia == null || v.Vigencia >= today))
                .OrderByDescending(v => v.CveVacante)
                .Take(50) // Evaluamos 50 vacantes
                .ToListAsync();

            var diccionarioOcupaciones = await _context.DiccionarioOcupacion
                .ToDictionaryAsync(d => d.CveOcupacion, d => $"{d.PuestosInclusivos} {d.DenominacionesNeutras}".Trim());

            string seekerMunName = "";
            if (seeker.CveMunicipio.HasValue)
            {
                float seekerMunKey = (float)seeker.CveMunicipio.Value;
                var smun = await _context.CatMunicipios.FirstOrDefaultAsync(m => m.CveMunicipios == seekerMunKey);
                if (smun != null && !string.IsNullOrEmpty(smun.Nombre))
                {
                    seekerMunName = smun.Nombre;
                }
            }
            var seekerCoords = GeoLocationService.GetCoordinates((int?)seeker.CveMunicipio, seekerMunName);

            var resultList = new List<object>();
            foreach (var vac in activeVacancies)
            {
                string? inclusiveTerms = null;
                if (vac.CveOcupacion.HasValue && diccionarioOcupaciones.TryGetValue(vac.CveOcupacion.Value, out var terms))
                {
                    inclusiveTerms = terms;
                }

                var matchScore = EmpresasController.CalculateMatchScore(vac, seeker, inclusiveTerms, activeSolicitud);
                
                string munName = "Tuxtla Gutiérrez";
                if (vac.CveMunicipio.HasValue)
                {
                    float munKey = (float)vac.CveMunicipio.Value;
                    var mun = await _context.CatMunicipios.FirstOrDefaultAsync(m => m.CveMunicipios == munKey);
                    if (mun != null && !string.IsNullOrEmpty(mun.Nombre))
                    {
                        munName = mun.Nombre;
                    }
                }

                var vacCoords = GeoLocationService.GetCoordinates(vac.CveMunicipio, munName, vac.CveVacante);
                double distanciaKm = GeoLocationService.CalculateDistanceKm(
                    seekerCoords.Lat, seekerCoords.Lng,
                    vacCoords.Lat, vacCoords.Lng
                );

                resultList.Add(new
                {
                    score = (int)matchScore.ScoreTotal, // Legacy
                    match = new
                    {
                        scorePuesto = matchScore.ScorePuesto,
                        scoreOcupacion = matchScore.ScoreOcupacion,
                        scoreExperiencia = matchScore.ScoreExperiencia,
                        scoreActividades = matchScore.ScoreActividades,
                        scoreCompetencias = matchScore.ScoreCompetencias,
                        scoreEscolaridad = matchScore.ScoreEscolaridad,
                        scoreTotal = matchScore.ScoreTotal
                    },
                    vacante = new
                    {
                        id = vac.CveVacante,
                        cveVacante = vac.CveVacante,
                        noVacante = vac.NoVacante ?? $"VAC-{vac.CveVacante}",
                        puestoOfrecido = vac.PuestoOfrecido,
                        cveUnOperativa = vac.CveUnOpertiva,
                        salario = vac.Salario ?? 0,
                        noPlazas = vac.NoPlazas ?? 1,
                        isPremium = (vac.Salario >= 15000 || matchScore.ScoreTotal >= 85),
                        distanciaKm = distanciaKm,
                        lat = vacCoords.Lat,
                        lng = vacCoords.Lng,
                        vigencia = vac.Vigencia,
                        estatus = vac.Estatus,
                        isVencida = (vac.Vigencia.HasValue && vac.Vigencia.Value.Date < today) || vac.Estatus == 4,
                        cveEscolaridadMin = vac.CveEscolaridadMin,
                        cveEscolaridadMax = vac.CveEscolaridadMax,
                        escolaridad = new
                        {
                            cveEscolaridad = vac.CveEscolaridadMin ?? 2,
                            descripcion = ConsejerosController.GetEscolaridadNombre(vac.CveEscolaridadMin)
                        },
                        edadMinima = (vac.Edad1.HasValue && vac.Edad1.Value > 0) ? vac.Edad1.Value : 18,
                        edadMaxima = (vac.Edad2.HasValue && vac.Edad2.Value > 0) ? vac.Edad2.Value : 60,
                        edad1 = vac.Edad1,
                        edad2 = vac.Edad2,
                        descripcion = !string.IsNullOrWhiteSpace(vac.ResumenOferta) ? vac.ResumenOferta : (!string.IsNullOrWhiteSpace(vac.Actividades) ? vac.Actividades : "Puesto operativo en área correspondiente con prestaciones conforme a la ley."),
                        modalidad = "Presencial",
                        tipoContrato = new { descripcion = "Indeterminado" },
                        tipoEmpleo = new { descripcion = "Tiempo Completo" },
                        empresa = new
                        {
                            nombre = vac.Empresa?.Nombre ?? "Empresa Confidencial"
                        },
                        municipio = new
                        {
                            nombre = munName
                        }
                    }
                });
            }

            return Ok(resultList.OrderByDescending(r => ((dynamic)r).match.scoreTotal).ToList());
        }

        [HttpPost("postular")]
        public async Task<IActionResult> Postularse([FromBody] PostularRequest request)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim) || userTypeClaim != "BUSCADOR")
            {
                return Unauthorized(new { error = "Solo buscadores autorizados pueden postularse." });
            }

            if (!int.TryParse(userIdClaim, out int seekerId))
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }
            var vacancy = await _context.Vacantes.FirstOrDefaultAsync(v => v.CveVacante == request.VacanteId);
            if (vacancy == null)
            {
                return NotFound(new { error = "La vacante no existe." });
            }

            var seekerForCheck = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == seekerId);
            bool vacanteCertificada = vacancy.PublicarBUE || vacancy.Estatus == 8 || vacancy.Estatus == 7 || vacancy.Estatus == 9;
            bool candidatoCertificado = seekerForCheck?.PublicarBUE == true;
            if (!vacanteCertificada)
            {
                return BadRequest(new { error = "La oferta debe contar con certificación (BUET, Solo Colocación o Bolsa Interna) para recibir postulaciones." });
            }
            if (!candidatoCertificado)
            {
                return BadRequest(new { error = "Para postularte debes contar con tu certificado BUET vigente." });
            }

            // Check if already applied
            var alreadyApplied = await _context.EnvioSeguimientos
                .AnyAsync(e => e.CveSolicitante == seekerId && e.CveVacante == request.VacanteId);

            if (alreadyApplied)
            {
                return BadRequest(new { error = "Ya se ha postulado previamente a esta vacante." });
            }

            var atencion = new AtencionSolicitante
            {
                CveSolicitante = seekerId,
                CveUser = 1, // System fallback
                Consejera = "Portal Buscador",
                Fecha = DateTime.Today,
                FechaRegistro = DateTime.Now,
                Hora = DateTime.Now.ToString("HH:mm"),
                CveEstatusCita = 2, // Atendido
                CveTipoCita = 1,
                CveExpediente = 1
            };
            _context.AtencionesSolicitante.Add(atencion);
            await _context.SaveChangesAsync();

            var application = new EnvioSeguimiento
            {
                CveSolicitante = seekerId,
                CveVacante = request.VacanteId,
                NoVacante = vacancy.NoVacante,
                FechaEnvio = DateTime.Today,
                HoraEnvio = DateTime.Now.ToString("hh:mm tt"),
                Colocado = "N",
                Status = 1, // Postulado
                CveAtencion = atencion.CveAtencion
            };

            _context.EnvioSeguimientos.Add(application);
            await _context.SaveChangesAsync();

            // Notify original counselor
            var seekerRecord = await _context.Solicitantes.FindAsync(seekerId);
            if (seekerRecord != null && !string.IsNullOrEmpty(seekerRecord.user_name))
            {
                var counselorUser = await _context.Users.FirstOrDefaultAsync(u => u.UserName == seekerRecord.user_name);
                if (counselorUser != null)
                {
                    var notif = new Sivilab.Core.Entities.NotificacionConsejero
                    {
                        CveUser = counselorUser.CveUser,
                        Mensaje = $"El candidato {seekerRecord.Nombre} {seekerRecord.Paterno} se ha postulado a la vacante '{vacancy.PuestoOfrecido}' de la empresa '{vacancy.Empresa?.Nombre}'.",
                        Fecha = DateTime.Now,
                        Leida = false,
                        Enlace = $"/admin?printEnvioId={application.CveEnvio}"
                    };
                    _context.NotificacionesConsejeros.Add(notif);
                    await _context.SaveChangesAsync();
                }
            }

            return Ok(new { message = "Postulación registrada con éxito en el SNE.", envioId = application.CveEnvio });
        }

        [HttpGet("recientes")]
        public async Task<IActionResult> GetRecientes()
        {
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            if (userTypeClaim != "INTERNAL")
            {
                return Unauthorized(new { error = "Solo el personal autorizado puede ver esta lista." });
            }

            var recientes = await _context.Solicitantes
                .OrderByDescending(s => s.Fecha_Alta)
                .Take(10)
                .Select(s => new
                {
                    id = s.CveSolicitante,
                    nombre = s.Nombre,
                    paterno = s.Paterno,
                    materno = s.Materno,
                    curp = s.Curp,
                    folio = s.Folio,
                    fechaAlta = s.Fecha_Alta
                })
                .ToListAsync();

            return Ok(recientes);
        }

        [HttpGet("postulaciones")]
        public async Task<IActionResult> GetPostulaciones()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim) || userTypeClaim != "BUSCADOR")
            {
                return Unauthorized(new { error = "Solo buscadores autorizados pueden ver sus postulaciones." });
            }

            if (!int.TryParse(userIdClaim, out int seekerId))
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }
            var applications = await _context.EnvioSeguimientos
                .Include(e => e.Vacante!)
                    .ThenInclude(v => v.Empresa)
                .Where(e => e.CveSolicitante == seekerId)
                .OrderByDescending(e => e.CveEnvio)
                .ToListAsync();

            var atencionIds = applications.Where(a => a.CveAtencion.HasValue).Select(a => a.CveAtencion!.Value).Distinct().ToList();
            var observaciones = await _context.SolicitantesObservacion
                .Where(o => atencionIds.Contains(o.CveAtencion))
                .ToListAsync();

            var result = new List<object>();
            foreach (var app in applications)
            {
                result.Add(new
                {
                    id = app.CveEnvio,
                    folio = $"POST-{app.CveSolicitante}-{app.CveVacante}",
                    fechaEnvio = app.FechaEnvio?.ToString("yyyy-MM-dd") ?? DateTime.Today.ToString("yyyy-MM-dd"),
                    colocado = app.Colocado ?? "N",
                    status = app.Status ?? 1,
                    fechaRechazo = app.FechaRechazo?.ToString("yyyy-MM-dd"),
                    fechaCol = app.FechaCol?.ToString("yyyy-MM-dd"),
                    seguimientos = observaciones
                        .Where(o => app.CveAtencion.HasValue && o.CveAtencion == app.CveAtencion.Value)
                        .OrderByDescending(o => o.Fecha)
                        .Select(o => new {
                            id = o.CveObservacion,
                            fecha = o.Fecha?.ToString("yyyy-MM-dd HH:mm") ?? "",
                            observacion = o.Observacion
                        }).ToList(),
                    vacante = new
                    {
                        id = app.Vacante?.CveVacante,
                        noVacante = app.Vacante?.NoVacante ?? $"VAC-{app.CveVacante}",
                        puestoOfrecido = app.Vacante?.PuestoOfrecido ?? "Puesto Confidencial",
                        empresa = new
                        {
                            nombre = app.Vacante?.Empresa?.Nombre ?? "Empresa Confidencial"
                        }
                    }
                });
            }

            return Ok(result);
        }

        // Helper calculation method triggered asynchronously in background
        private void TriggerBackgroundScoreRecalculation(int seekerId, List<int> seekerSkills, List<string> seekerModalities)
        {
            _ = Task.Run(async () =>
            {
                await RecalculateScoresForSeekerInternal(seekerId, seekerSkills, seekerModalities);
            });
        }

        private async Task RecalculateScoresForSeekerInternal(int seekerId, List<int> seekerSkills, List<string> seekerModalities)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<SivilabDbContext>();

                var seeker = await db.Solicitantes.AsNoTracking().FirstOrDefaultAsync(s => s.CveSolicitante == seekerId);
                if (seeker == null) return;

                // Remove existing scores
                var existingScores = await db.MatchingScores
                    .Where(m => m.IdSolicitud == seekerId)
                    .ToListAsync();
                if (existingScores.Count > 0)
                {
                    db.MatchingScores.RemoveRange(existingScores);
                    await db.SaveChangesAsync();
                }

                // Fetch active vacancies
                var vacancies = await db.Vacantes
                    .Include(v => v.VacanteModalidades)
                    .Where(v => v.Estatus == 1)
                    .AsNoTracking()
                    .ToListAsync();

                var diccionarioOcupaciones = await db.DiccionarioOcupacion
                    .ToDictionaryAsync(d => d.CveOcupacion, d => $"{d.PuestosInclusivos} {d.DenominacionesNeutras}".Trim());

                var newScores = new List<MatchingScore>();

                foreach (var vacancy in vacancies)
                {
                    string? inclusiveTerms = null;
                    if (vacancy.CveOcupacion.HasValue && diccionarioOcupaciones.TryGetValue(vacancy.CveOcupacion.Value, out var terms))
                    {
                        inclusiveTerms = terms;
                    }

                    var matchScore = EmpresasController.CalculateMatchScore(vacancy, seeker, inclusiveTerms);
                    newScores.Add(matchScore);
                }

                if (newScores.Count > 0)
                {
                    db.MatchingScores.AddRange(newScores);
                    await db.SaveChangesAsync();
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[MatchingScore Background] Exception for seeker {seekerId}: {ex.Message}");
            }
        }

        // =====================================================================
        // ENDPOINTS PRIMERA INFANCIA (< 16 AÑOS)
        // =====================================================================

        [AllowAnonymous]
        [HttpGet("{id}/primera-infancia")]
        public async Task<IActionResult> GetPrimeraInfancia(int id)
        {
            var registros = await _context.SolicitantePrimeraInfancia
                .Where(p => p.CveSolicitante == id)
                .OrderByDescending(p => p.CvePrimeraInfancia)
                .ToListAsync();

            var escolaridadesMap = await _context.CatEscolaridadPrimeraInfancia
                .ToDictionaryAsync(e => e.CveEscolaridad, e => e.Descripcion);

            var result = registros.Select(r => new
            {
                cvePrimeraInfancia = r.CvePrimeraInfancia,
                cveSolicitante = r.CveSolicitante,
                cveGenero = r.CveGenero,
                genero = r.CveGenero == 1 ? "Masculino" : (r.CveGenero == 2 ? "Femenino" : "Otro"),
                cveEscolaridad = r.CveEscolaridad,
                escolaridad = r.CveEscolaridad.HasValue && escolaridadesMap.ContainsKey(r.CveEscolaridad.Value) 
                    ? escolaridadesMap[r.CveEscolaridad.Value] 
                    : "No especificado",
                fechaNacimiento = r.FechaNacimiento?.ToString("yyyy-MM-dd"),
                edad = r.FechaNacimiento.HasValue ? (int)((DateTime.Now - r.FechaNacimiento.Value).TotalDays / 365.25) : 0
            });

            return Ok(result);
        }

        [AllowAnonymous]
        [HttpPost("{id}/primera-infancia")]
        public async Task<IActionResult> AddPrimeraInfancia(int id, [FromBody] CreatePrimeraInfanciaDto dto)
        {
            if (dto == null) return BadRequest("Datos inválidos.");

            var seeker = await _context.Solicitantes.FindAsync(id);
            if (seeker == null) return NotFound("Solicitante no encontrado");

            var item = new SolicitantePrimeraInfancia
            {
                CveSolicitante = id,
                CveGenero = dto.CveGenero,
                CveEscolaridad = dto.CveEscolaridad,
                FechaNacimiento = dto.FechaNacimiento
            };

            _context.SolicitantePrimeraInfancia.Add(item);
            await _context.SaveChangesAsync();

            // Auto update count of menores & dependientes in Solicitante
            var currentCount = await _context.SolicitantePrimeraInfancia.CountAsync(p => p.CveSolicitante == id);
            seeker.Menores = currentCount;
            seeker.Dependientes = (seeker.Mayores ?? 0) + seeker.Menores;

            await _context.SaveChangesAsync();

            return Ok(new { message = "Menor de 16 años registrado exitosamente", cvePrimeraInfancia = item.CvePrimeraInfancia });
        }

        [AllowAnonymous]
        [HttpDelete("{id}/primera-infancia/{cvePrimeraInfancia}")]
        public async Task<IActionResult> DeletePrimeraInfancia(int id, int cvePrimeraInfancia)
        {
            var item = await _context.SolicitantePrimeraInfancia
                .FirstOrDefaultAsync(p => p.CvePrimeraInfancia == cvePrimeraInfancia && p.CveSolicitante == id);

            if (item == null) return NotFound("Registro no encontrado");

            _context.SolicitantePrimeraInfancia.Remove(item);
            await _context.SaveChangesAsync();

            var seeker = await _context.Solicitantes.FindAsync(id);
            if (seeker != null)
            {
                var currentCount = await _context.SolicitantePrimeraInfancia.CountAsync(p => p.CveSolicitante == id);
                seeker.Menores = currentCount;
                seeker.Dependientes = (seeker.Mayores ?? 0) + seeker.Menores;
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = "Registro eliminado exitosamente" });
        }

        [AllowAnonymous]
        [HttpGet("{id}/discapacidades")]
        public async Task<IActionResult> GetDiscapacidades(int id)
        {
            var list = await (from ds in _context.DiscapacidadSol
                              join cd in _context.CatDiscapacidad on ds.CveDiscapacidad equals cd.CveDiscapacidad into cdGroup
                              from cd in cdGroup.DefaultIfEmpty()
                              where ds.CveSolicitante == id
                              select new
                              {
                                  cveDiscapacidadSol = ds.CveDiscapacidadSol,
                                  cveDiscapacidad = ds.CveDiscapacidad,
                                  cveSolicitante = ds.CveSolicitante,
                                  discapacidad = cd != null ? cd.Descripcion : "Discapacidad " + ds.CveDiscapacidad
                              }).ToListAsync();

            return Ok(list);
        }

        [AllowAnonymous]
        [HttpPost("{id}/discapacidades")]
        public async Task<IActionResult> AddDiscapacidad(int id, [FromBody] CreateDiscapacidadDto dto)
        {
            var seeker = await _context.Solicitantes.FindAsync(id);
            if (seeker == null) return NotFound("Solicitante no encontrado");

            var existing = await _context.DiscapacidadSol
                .FirstOrDefaultAsync(d => d.CveSolicitante == id && d.CveDiscapacidad == dto.CveDiscapacidad);
            if (existing != null)
            {
                return BadRequest(new { error = "La discapacidad ya está registrada para este solicitante." });
            }

            var item = new DiscapacidadSol
            {
                CveSolicitante = id,
                CveDiscapacidad = dto.CveDiscapacidad
            };

            _context.DiscapacidadSol.Add(item);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Discapacidad agregada exitosamente", cveDiscapacidadSol = item.CveDiscapacidadSol });
        }

        [AllowAnonymous]
        [HttpDelete("{id}/discapacidades/{cveDiscapacidadSol}")]
        public async Task<IActionResult> DeleteDiscapacidad(int id, int cveDiscapacidadSol)
        {
            var item = await _context.DiscapacidadSol
                .FirstOrDefaultAsync(d => d.CveDiscapacidadSol == cveDiscapacidadSol && d.CveSolicitante == id);

            if (item == null) return NotFound("Registro no encontrado");

            _context.DiscapacidadSol.Remove(item);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Discapacidad eliminada exitosamente" });
        }

        // GET: api/buscadores/5/expediente/pdf
        [HttpGet("{id}/expediente/pdf")]
        public async Task<IActionResult> GetExpedientePdf(int id)
        {
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            bool isInternalUser = userTypeClaim == "INTERNAL" || userTypeClaim == "ADMIN" || userTypeClaim == "CONSEJERO" || userTypeClaim == "ADMINISTRADOR";
            
            if (!isInternalUser)
                return Forbid();

            try
            {
                var result = await GetExpediente(id);
                if (result is not OkObjectResult okResult) return StatusCode(500, "Error obteniendo datos del expediente");
                
                var items = okResult.Value as System.Collections.Generic.IEnumerable<ExpedienteItem>;
                if (items == null) return StatusCode(500, "Formato de datos incorrecto");

                var buscador = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == id);
                var nombreCompleto = buscador != null ? $"{buscador.Nombre} {buscador.Paterno} {buscador.Materno}".Trim() : "Buscador SNE";

                var logoIzqPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "logo_izq.png");
                var logoDerPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "logo_der.png");
                var plecaPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "pleca.png");

                QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;
                QuestPDF.Settings.UseSystemFonts = true;

                var document = QuestPDF.Fluent.Document.Create(container =>
                {
                    container.Page(page =>
                    {
                        page.Size(QuestPDF.Helpers.PageSizes.Letter);
                        page.MarginTop(1.5f, QuestPDF.Infrastructure.Unit.Centimetre);
                        page.MarginBottom(1f, QuestPDF.Infrastructure.Unit.Centimetre);
                        page.MarginLeft(2f, QuestPDF.Infrastructure.Unit.Centimetre);
                        page.MarginRight(2f, QuestPDF.Infrastructure.Unit.Centimetre);
                        page.PageColor(QuestPDF.Helpers.Colors.White);
                        page.DefaultTextStyle(x => x.FontSize(10).FontColor(QuestPDF.Helpers.Colors.Black));

                        page.Header().Column(col =>
                        {
                            col.Item().Row(row =>
                            {
                                if (System.IO.File.Exists(logoIzqPath)) 
                                    row.ConstantItem(120).Image(logoIzqPath);
                                else 
                                    row.ConstantItem(120);

                                row.RelativeItem().AlignCenter().Column(c => 
                                {
                                    c.Item().Text("SECRETARÍA DE ECONOMÍA Y DEL TRABAJO").FontSize(12).Bold().FontColor("#611232");
                                    c.Item().Text("SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO").FontSize(10).FontColor(QuestPDF.Helpers.Colors.Grey.Darken2);
                                    c.Item().Text("DIRECCIÓN DE VINCULACIÓN LABORAL").FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                });

                                if (System.IO.File.Exists(logoDerPath)) 
                                    row.ConstantItem(120).AlignRight().Image(logoDerPath);
                                else 
                                    row.ConstantItem(120);
                            });

                            col.Item().PaddingTop(20).AlignCenter().Column(c =>
                            {
                                c.Item().AlignCenter().Text("Expediente del Buscador").FontSize(16).Bold().FontColor(QuestPDF.Helpers.Colors.Black);
                                c.Item().AlignCenter().Text(nombreCompleto.ToUpper()).FontSize(11).FontColor(QuestPDF.Helpers.Colors.Grey.Darken2);
                                c.Item().AlignCenter().Text($"Fecha de emisión: {DateTime.Now:d 'de' MMMM 'de' yyyy} | ID Sistema: {id}").FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                            });

                            col.Item().PaddingTop(15).LineHorizontal(4).LineColor("#611232");
                        });

                        page.Content().PaddingTop(20).Column(col =>
                        {
                            foreach (var item in items)
                            {
                                col.Item().PaddingTop(15).PaddingBottom(15).Column(c =>
                                {
                                    // Row 1: Tipo, Fecha, Estatus
                                    c.Item().Row(row =>
                                    {
                                        // Badge Tipo
                                        row.AutoItem().Background("#f3e8eb").PaddingVertical(4).PaddingHorizontal(12)
                                           .Text(item.Tipo.ToUpper()).FontSize(9).Bold().FontColor("#611232");
                                        
                                        // Fecha
                                        var fechaStr = item.Fecha.HasValue
                                            ? (item.Fecha.Value.TimeOfDay == TimeSpan.Zero
                                                ? item.Fecha.Value.ToString("d 'de' MMMM 'de' yyyy")
                                                : item.Fecha.Value.ToString("d 'de' MMMM 'de' yyyy 'a las' h:mm tt"))
                                            : "Fecha desconocida";
                                        row.RelativeItem().PaddingLeft(15).AlignMiddle()
                                           .Text(fechaStr).FontSize(9).SemiBold().FontColor(QuestPDF.Helpers.Colors.Grey.Darken2);

                                        // Badge Estatus
                                        if (!string.IsNullOrEmpty(item.Estatus))
                                        {
                                            row.AutoItem().Background("#f1f5f9").PaddingVertical(4).PaddingHorizontal(12)
                                               .Text(item.Estatus.ToUpper()).FontSize(9).Bold().FontColor(QuestPDF.Helpers.Colors.Grey.Darken3);
                                        }
                                    });

                                    // Row 2: Descripcion
                                    c.Item().PaddingTop(10).Text(item.Descripcion).FontSize(10).FontColor(QuestPDF.Helpers.Colors.Grey.Darken3).Justify();

                                    // Row 3: Details grid (if exists)
                                    bool hasPuestoOrSueldo = !string.IsNullOrEmpty(item.PuestoOfrecido) || item.Sueldo.HasValue;
                                    bool hasEmpresaOrRfc = !string.IsNullOrEmpty(item.EmpresaNombre) || !string.IsNullOrEmpty(item.EmpresaRFC);

                                    if (hasPuestoOrSueldo || hasEmpresaOrRfc)
                                    {
                                        c.Item().PaddingTop(15).Row(row =>
                                        {
                                            // Col 1
                                            row.RelativeItem().Column(col1 =>
                                            {
                                                if (!string.IsNullOrEmpty(item.PuestoOfrecido))
                                                {
                                                    col1.Item().Text("PUESTO").FontSize(7).SemiBold().FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                                    col1.Item().PaddingBottom(10).Text(item.PuestoOfrecido).FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Darken4);
                                                }
                                                if (!string.IsNullOrEmpty(item.EmpresaNombre))
                                                {
                                                    col1.Item().Text("EMPRESA").FontSize(7).SemiBold().FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                                    col1.Item().Text(item.EmpresaNombre).FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Darken4);
                                                }
                                            });

                                            // Col 2
                                            row.RelativeItem().Column(col2 =>
                                            {
                                                if (item.Sueldo.HasValue)
                                                {
                                                    col2.Item().Text("SUELDO OFRECIDO").FontSize(7).SemiBold().FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                                    col2.Item().PaddingBottom(10).Text(item.Sueldo.Value.ToString("C")).FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Darken4);
                                                }
                                                if (!string.IsNullOrEmpty(item.EmpresaRFC))
                                                {
                                                    col2.Item().Text("RFC EMPRESA").FontSize(7).SemiBold().FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                                    col2.Item().Text(item.EmpresaRFC).FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Darken4);
                                                }
                                            });
                                        });
                                    }

                                    // Generado por (en el reporte oficial PDF se muestra el consejero supervisor si es apoyo)
                                    var consejeroPdf = !string.IsNullOrEmpty(item.ConsejeroReporte) ? item.ConsejeroReporte : item.ConsejeroCita;
                                    if (!string.IsNullOrEmpty(consejeroPdf) && item.Tipo.ToUpper() != "PERFILAMIENTO_PSIC")
                                    {
                                        c.Item().PaddingTop(8).AlignRight().Text($"Generado por: {consejeroPdf}").FontSize(8).Italic().FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                    }
                                });

                                col.Item().LineHorizontal(1).LineColor(QuestPDF.Helpers.Colors.Grey.Lighten3);
                            }

                            if (!items.Any())
                            {
                                col.Item().PaddingTop(20).AlignCenter().Text("No hay registros en el expediente.").FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                            }
                        });

                        page.Footer().Column(col =>
                        {
                            col.Item().AlignCenter().Text("Este documento es de uso exclusivo y fue generado por SIVILAB - Sistema de Bolsa de Trabajo y Consejería.").FontSize(7).FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                            if (System.IO.File.Exists(plecaPath))
                            {
                                col.Item().PaddingTop(5).Image(plecaPath);
                            }
                        });
                    });
                });

                using var stream = new System.IO.MemoryStream();
                document.GeneratePdf(stream);
                return File(stream.ToArray(), "application/pdf", $"Expediente_{nombreCompleto.Replace(" ", "_")}.pdf");
            }
            catch (Exception ex)
            {
                var errMsg = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                Console.WriteLine($"Error fetching expediente for buscador {id}: {errMsg}");
                return StatusCode(500, $"Error al generar el PDF: {errMsg}");
            }
        }

        // GET: api/buscadores/5/expediente
        [HttpGet("{id}/expediente")]
        public async Task<IActionResult> GetExpediente(int id)
        {
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            bool isInternalUser = userTypeClaim == "INTERNAL" || userTypeClaim == "ADMIN" || userTypeClaim == "CONSEJERO" || userTypeClaim == "ADMINISTRADOR";
            
            if (!isInternalUser)
                return Forbid();

            try
            {
                var pId = new Microsoft.Data.SqlClient.SqlParameter("@CveSolicitante", id);
                List<ExpedienteItem> items;

                try
                {
                    items = await _context.Database.SqlQueryRaw<ExpedienteItem>("EXEC [dbo].[sp_Buscador_Expediente] @CveSolicitante", pId).ToListAsync();
                }
                catch
                {
                    var sql = @"
                        SELECT 
                            CASE 
                                WHEN a.CveTipoCita = 10 
                                     OR o.Observacion LIKE '%[LLAMADA CALL CENTER%' 
                                     OR o.Observacion LIKE '%[SEGUIMIENTO DE CITA%' 
                                     OR o.Observacion LIKE '%[SEGUIMIENTO LIBRE%' 
                                     OR o.Observacion LIKE '%[ATENCIÓN LIBRE%'
                                     OR o.Observacion LIKE '%[ATENCION LIBRE%'
                                     OR orig.Descripcion LIKE '%LLAMADA%'
                                THEN 'SEGUIMIENTO DE CITA'
                                ELSE 'CITA'
                            END AS Tipo,
                            a.Fecha AS Fecha,
                            ISNULL(o.Observacion, 'Cita registrada sin observaciones') AS Descripcion,
                            ISNULL(c.Descripcion, 'Registrada') AS Estatus,
                            NULL AS FechaEnvio,
                            NULL AS FechaColocacion,
                            NULL AS FechaRechazo,
                            NULL AS PuestoOfrecido,
                            CAST(NULL AS DECIMAL(18,2)) AS Sueldo,
                            NULL AS EmpresaNombre,
                            NULL AS EmpresaRFC,
                            COALESCE(
                                NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
                                NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
                                uCita.user_name,
                                'Personal SIVILAB'
                            ) AS ConsejeroCita,
                            CASE 
                                WHEN (awCita.Role = 'Apoyo_Consejero' OR awCita.Role LIKE '%Apoyo%' OR EXISTS (SELECT 1 FROM UsuarioRoles ur WHERE ur.UsuarioId = uCita.CveUser AND ur.RoleId = 6))
                                     AND uCita.CveConsejero IS NOT NULL
                                THEN COALESCE(
                                    NULLIF(LTRIM(RTRIM(uSupCita.Nombre)), ''),
                                    NULLIF(LTRIM(RTRIM(ISNULL(awSupCita.Nombre, '') + ' ' + ISNULL(awSupCita.Paterrno, '') + ' ' + ISNULL(awSupCita.Materno, ''))), ''),
                                    uSupCita.user_name
                                )
                                ELSE COALESCE(
                                    NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
                                    NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
                                    uCita.user_name,
                                    'Personal SIVILAB'
                                )
                            END AS ConsejeroReporte,
                            COALESCE(
                                NULLIF(LTRIM(RTRIM(uObs.Nombre)), ''),
                                NULLIF(LTRIM(RTRIM(ISNULL(awObs.Nombre, '') + ' ' + ISNULL(awObs.Paterrno, '') + ' ' + ISNULL(awObs.Materno, ''))), ''),
                                uObs.user_name,
                                NULLIF(LTRIM(RTRIM(uUlt.Nombre)), ''),
                                NULLIF(LTRIM(RTRIM(ISNULL(awUlt.Nombre, '') + ' ' + ISNULL(awUlt.Paterrno, '') + ' ' + ISNULL(awUlt.Materno, ''))), ''),
                                uUlt.user_name,
                                CASE 
                                    WHEN (o.Observacion LIKE '%CALL CENTER%' OR o.Observacion LIKE '%ATENCIÓN CIUDADANA%' OR o.Observacion LIKE '%ATENCION CIUDADANA%' OR o.Fecha = a.FechaCanalizado) 
                                         AND a.CveUserCanalizo IS NOT NULL
                                    THEN COALESCE(
                                        NULLIF(LTRIM(RTRIM(uCan.Nombre)), ''),
                                        NULLIF(LTRIM(RTRIM(ISNULL(awCan.Nombre, '') + ' ' + ISNULL(awCan.Paterrno, '') + ' ' + ISNULL(awCan.Materno, ''))), ''),
                                        uCan.user_name,
                                        NULLIF(LTRIM(RTRIM(a.CveUserCanalizo)), '')
                                    )
                                    ELSE NULL
                                END,
                                NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
                                NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
                                uCita.user_name,
                                'Personal SIVILAB'
                            ) AS ConsejeroObservacion,
                            COALESCE(
                                NULLIF(LTRIM(RTRIM(uCan.Nombre)), ''),
                                NULLIF(LTRIM(RTRIM(ISNULL(awCan.Nombre, '') + ' ' + ISNULL(awCan.Paterrno, '') + ' ' + ISNULL(awCan.Materno, ''))), ''),
                                uCan.user_name,
                                NULLIF(LTRIM(RTRIM(a.CveUserCanalizo)), ''),
                                NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
                                NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
                                uCita.user_name,
                                'Personal SIVILAB'
                            ) AS ConsejeroGenerador,
                            a.CveAtencion AS CveAtencion,
                            CAST(NULL AS INT) AS CveVacante,
                            CAST(o.Fecha AS DATETIME) AS FechaObservacion,
                            CAST(o.Hora AS VARCHAR(50)) AS HoraObservacion,
                            ISNULL(orig.Descripcion, 'NO ESPECIFICADO') AS OrigenAtencion
                        FROM AtencionSolicitante a
                        LEFT JOIN SolicitanteObservacion o ON a.CveAtencion = o.CveAtencion
                        LEFT JOIN CatEstatusCita c ON a.CveEstatusCita = c.CveEstatusCita
                        LEFT JOIN CatOrigenCita orig ON a.CveOrigenAtencion = orig.CveOrigenCita
                        LEFT JOIN Users uCita ON a.CveUser = uCita.CveUser
                        LEFT JOIN Acceso_Web awCita ON uCita.user_name = awCita.UserName
                        LEFT JOIN Users uSupCita ON uCita.CveConsejero = uSupCita.CveUser
                        LEFT JOIN Acceso_Web awSupCita ON uSupCita.user_name = awSupCita.UserName
                        LEFT JOIN Users uCan ON (uCan.CveUser = TRY_CAST(a.CveUserCanalizo AS INT) OR uCan.user_name = a.CveUserCanalizo)
                        LEFT JOIN Acceso_Web awCan ON uCan.user_name = awCan.UserName
                        LEFT JOIN Users uObs ON o.CveUser = uObs.CveUser
                        LEFT JOIN Acceso_Web awObs ON uObs.user_name = awObs.UserName
                        LEFT JOIN Users uUlt ON o.CveUserUltimo = uUlt.CveUser
                        LEFT JOIN Acceso_Web awUlt ON uUlt.user_name = awUlt.UserName
                        WHERE a.CveSolicitante = @p0

                        UNION ALL

                        SELECT 
                            CASE WHEN es.Status = 4 THEN 'COLOCACION' ELSE 'POSTULACION' END AS Tipo,
                            es.FechaEnvio AS Fecha,
                            'Oferta: ' + ISNULL(v.PuestoOfrecido, 'Desconocida') AS Descripcion,
                            CASE es.Status 
                                WHEN 1 THEN 'Enviado' 
                                WHEN 2 THEN 'En Proceso' 
                                WHEN 3 THEN 'Rechazado' 
                                WHEN 4 THEN 'Colocado' 
                                ELSE 'Otro' 
                            END AS Estatus,
                            es.FechaEnvio AS FechaEnvio,
                            es.FechaCol AS FechaColocacion,
                            es.FechaRechazo AS FechaRechazo,
                            v.PuestoOfrecido AS PuestoOfrecido,
                            v.Salario AS Sueldo,
                            e.Nombre AS EmpresaNombre,
                            e.RFC AS EmpresaRFC,
                            COALESCE(
                                NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
                                NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
                                uEnv.user_name,
                                'Consejero SIVILAB'
                            ) AS ConsejeroCita,
                            CASE 
                                WHEN (awEnv.Role = 'Apoyo_Consejero' OR awEnv.Role LIKE '%Apoyo%' OR EXISTS (SELECT 1 FROM UsuarioRoles ur WHERE ur.UsuarioId = uEnv.CveUser AND ur.RoleId = 6))
                                     AND uEnv.CveConsejero IS NOT NULL
                                THEN COALESCE(
                                    NULLIF(LTRIM(RTRIM(uSupEnv.Nombre)), ''),
                                    NULLIF(LTRIM(RTRIM(ISNULL(awSupEnv.Nombre, '') + ' ' + ISNULL(awSupEnv.Paterrno, '') + ' ' + ISNULL(awSupEnv.Materno, ''))), ''),
                                    uSupEnv.user_name
                                )
                                ELSE COALESCE(
                                    NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
                                    NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
                                    uEnv.user_name,
                                    'Consejero SIVILAB'
                                )
                            END AS ConsejeroReporte,
                            NULL AS ConsejeroObservacion,
                            COALESCE(
                                NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
                                NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
                                uEnv.user_name,
                                'Consejero SIVILAB'
                            ) AS ConsejeroGenerador,
                            es.CveEnvio AS CveAtencion,
                            es.CveVacante AS CveVacante,
                            CAST(NULL AS DATETIME) AS FechaObservacion,
                            CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
                            CAST(NULL AS VARCHAR(100)) AS OrigenAtencion
                        FROM EnvioSeguimiento es
                        LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
                        LEFT JOIN CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
                        LEFT JOIN Users uEnv ON (es.CveUserEnvio = uEnv.CveUser OR es.CveConsejeroEnvio2 = uEnv.CveUser OR es.CveConsejeroEnvio = uEnv.user_name)
                        LEFT JOIN Acceso_Web awEnv ON uEnv.user_name = awEnv.UserName
                        LEFT JOIN Users uSupEnv ON uEnv.CveConsejero = uSupEnv.CveUser
                        LEFT JOIN Acceso_Web awSupEnv ON uSupEnv.user_name = awSupEnv.UserName
                        WHERE es.CveSolicitante = @p0

                        UNION ALL

                        SELECT 
                            'EVENTO' AS Tipo,
                            eds.Fecha AS Fecha,
                            ISNULL(ev.Descripcion, 'Evento de reclutamiento') AS Descripcion,
                            'Asistió / Inscrito' AS Estatus,
                            NULL AS FechaEnvio,
                            NULL AS FechaColocacion,
                            NULL AS FechaRechazo,
                            NULL AS PuestoOfrecido,
                            CAST(NULL AS DECIMAL(18,2)) AS Sueldo,
                            NULL AS EmpresaNombre,
                            NULL AS EmpresaRFC,
                            NULL AS ConsejeroCita,
                            NULL AS ConsejeroReporte,
                            NULL AS ConsejeroObservacion,
                            CAST(NULL AS VARCHAR(100)) AS ConsejeroGenerador,
                            CAST(NULL AS INT) AS CveAtencion,
                            CAST(NULL AS INT) AS CveVacante,
                            CAST(NULL AS DATETIME) AS FechaObservacion,
                            CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
                            CAST(NULL AS VARCHAR(100)) AS OrigenAtencion
                        FROM EventoDetalleSolicitante eds
                        LEFT JOIN Eventos ev ON eds.CveEvento = ev.CveEvento
                        WHERE eds.CveSolicitante = @p0

                        UNION ALL
                        
                        SELECT 
                            'PERFILAMIENTO_PSIC' AS Tipo,
                            bp.FechaAplicacion AS Fecha,
                            'Prueba ' + bp.TipoPrueba + ' aplicada.' AS Descripcion,
                            'Aplicada' AS Estatus,
                            NULL AS FechaEnvio,
                            NULL AS FechaColocacion,
                            NULL AS FechaRechazo,
                            'Prueba Psicométrica: ' + bp.TipoPrueba AS PuestoOfrecido,
                            CAST(NULL AS DECIMAL(18,2)) AS Sueldo,
                            NULL AS EmpresaNombre,
                            NULL AS EmpresaRFC,
                            ISNULL(bp.EvaluadorUser, 'Bolsa Digital') AS ConsejeroCita,
                            ISNULL(bp.EvaluadorUser, 'Bolsa Digital') AS ConsejeroReporte,
                            NULL AS ConsejeroObservacion,
                            ISNULL(bp.EvaluadorUser, 'Bolsa Digital') AS ConsejeroGenerador,
                            CAST(NULL AS INT) AS CveAtencion,
                            CAST(NULL AS INT) AS CveVacante,
                            CAST(NULL AS DATETIME) AS FechaObservacion,
                            CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
                            CAST(NULL AS VARCHAR(100)) AS OrigenAtencion
                        FROM BuscadorPsicometria bp
                        WHERE bp.CveSolicitante = @p0
                        
                        ORDER BY Fecha DESC, FechaObservacion DESC;
                    ";
                    var p0 = new Microsoft.Data.SqlClient.SqlParameter("@p0", id);
                    items = await _context.Database.SqlQueryRaw<ExpedienteItem>(sql, p0).ToListAsync();
                }

                // Enriquecer Fecha / FechaEnvio / FechaColocacion / FechaRechazo con las horas reales guardadas
                var enviosHoras = await _context.EnvioSeguimientos
                    .Where(e => e.CveSolicitante == id)
                    .Select(e => new { e.CveEnvio, e.CveAtencion, e.HoraEnvio, e.HoraCol, e.HoraRechazo })
                    .ToDictionaryAsync(e => e.CveEnvio, e => e);

                var linkedAtencionIds = enviosHoras.Values
                    .Where(e => e.CveAtencion.HasValue)
                    .Select(e => e.CveAtencion!.Value)
                    .Distinct()
                    .ToList();

                var atencionesHoras = await _context.AtencionesSolicitante
                    .Where(a => (a.CveSolicitante == id || linkedAtencionIds.Contains(a.CveAtencion)) && a.Hora != null && a.Hora != "")
                    .Select(a => new { a.CveAtencion, a.Hora })
                    .ToDictionaryAsync(a => a.CveAtencion, a => a.Hora);

                // Homogeneizar Tipo para Seguimientos de Cita / Llamadas Call Center y combinar horas reales
                foreach (var item in items)
                {
                    if (item.Tipo == "CITA" && (
                        (item.Descripcion != null && (
                            item.Descripcion.Contains("[LLAMADA CALL CENTER", StringComparison.OrdinalIgnoreCase) ||
                            item.Descripcion.Contains("[SEGUIMIENTO DE CITA", StringComparison.OrdinalIgnoreCase) ||
                            item.Descripcion.Contains("[SEGUIMIENTO LIBRE", StringComparison.OrdinalIgnoreCase) ||
                            item.Descripcion.Contains("[ATENCIÓN LIBRE", StringComparison.OrdinalIgnoreCase) ||
                            item.Descripcion.Contains("[ATENCION LIBRE", StringComparison.OrdinalIgnoreCase)
                        )) ||
                        (item.OrigenAtencion != null && item.OrigenAtencion.Contains("LLAMADA", StringComparison.OrdinalIgnoreCase))
                    ))
                    {
                        item.Tipo = "SEGUIMIENTO DE CITA";
                    }

                    if (item.Tipo == "CITA" || item.Tipo == "SEGUIMIENTO DE CITA")
                    {
                        string? horaAtencion = null;
                        if (item.CveAtencion.HasValue && atencionesHoras.TryGetValue(item.CveAtencion.Value, out var hA))
                            horaAtencion = hA;
                        else if (!string.IsNullOrWhiteSpace(item.HoraObservacion))
                            horaAtencion = item.HoraObservacion;

                        item.Fecha = CombineDateAndTimeString(item.Fecha, horaAtencion);
                    }
                    else if (item.Tipo == "POSTULACION" || item.Tipo == "COLOCACION")
                    {
                        if (item.CveAtencion.HasValue && enviosHoras.TryGetValue(item.CveAtencion.Value, out var hE))
                        {
                            string? horaEnvio = hE.HoraEnvio;
                            if (string.IsNullOrWhiteSpace(horaEnvio) && hE.CveAtencion.HasValue && atencionesHoras.TryGetValue(hE.CveAtencion.Value, out var hAtencionEnvio))
                            {
                                horaEnvio = hAtencionEnvio;
                            }

                            item.FechaEnvio = CombineDateAndTimeString(item.FechaEnvio, horaEnvio);
                            item.FechaColocacion = CombineDateAndTimeString(item.FechaColocacion, hE.HoraCol);
                            item.FechaRechazo = CombineDateAndTimeString(item.FechaRechazo, hE.HoraRechazo);
                            item.Fecha = CombineDateAndTimeString(item.Fecha, item.Tipo == "COLOCACION" && !string.IsNullOrWhiteSpace(hE.HoraCol) ? hE.HoraCol : horaEnvio);
                        }
                    }
                }

                // Las citas eliminadas solo deben ser visibles para el Administrador
                var roleClaims = User.Claims
                    .Where(c => c.Type == System.Security.Claims.ClaimTypes.Role || c.Type == "rol" || c.Type == "Role" || c.Type == "UserType" || c.Type == "idRol" || c.Type == "IdRol")
                    .Select(c => c.Value)
                    .ToList();

                bool isAdmin = roleClaims.Any(r => 
                    string.Equals(r, "ADMINISTRADOR", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(r, "ADMIN", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(r, "Administrador", StringComparison.OrdinalIgnoreCase) ||
                    r == "1"
                ) || User.IsInRole("ADMINISTRADOR") || User.IsInRole("ADMIN") || User.IsInRole("Administrador");

                if (!isAdmin)
                {
                    items = items.Where(item => 
                        !((item.Tipo == "CITA" || item.Tipo == "SEGUIMIENTO DE CITA") && (
                            string.Equals(item.Estatus, "Eliminada", StringComparison.OrdinalIgnoreCase) ||
                            (item.Estatus != null && item.Estatus.Contains("Eliminad", StringComparison.OrdinalIgnoreCase)) ||
                            (item.Descripcion != null && item.Descripcion.Contains("Eliminación de cita", StringComparison.OrdinalIgnoreCase))
                        ))
                    ).ToList();
                }

                return Ok(items);
            }
            catch (Exception ex)
            {
                var errMsg = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                Console.WriteLine($"Error fetching expediente for buscador {id}: {errMsg}");
                return StatusCode(500, $"Error al recuperar el expediente: {errMsg}");
            }
        }

        private static DateTime? CombineDateAndTimeString(DateTime? date, string? timeStr)
        {
            if (!date.HasValue) return null;
            if (date.Value.TimeOfDay != TimeSpan.Zero) return date;
            if (string.IsNullOrWhiteSpace(timeStr)) return date;

            var normalized = timeStr.Trim()
                .Replace("p. m.", "PM", StringComparison.OrdinalIgnoreCase)
                .Replace("p.m.", "PM", StringComparison.OrdinalIgnoreCase)
                .Replace("a. m.", "AM", StringComparison.OrdinalIgnoreCase)
                .Replace("a.m.", "AM", StringComparison.OrdinalIgnoreCase)
                .Replace("PM", " PM", StringComparison.OrdinalIgnoreCase)
                .Replace("AM", " AM", StringComparison.OrdinalIgnoreCase);

            while (normalized.Contains("  "))
                normalized = normalized.Replace("  ", " ");

            if (DateTime.TryParse(normalized, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var parsed))
            {
                return date.Value.Date.Add(parsed.TimeOfDay);
            }
            return date;
        }
    }

    public class CreatePrimeraInfanciaDto
    {
        public int CveGenero { get; set; } = 1;
        public int CveEscolaridad { get; set; } = 1;
        public DateTime FechaNacimiento { get; set; } = DateTime.Today;
    }

    public class CreateDiscapacidadDto
    {
        public int CveDiscapacidad { get; set; }
    }

    public class ExpedienteItem
    {
        public string Tipo { get; set; } = string.Empty;
        public DateTime? Fecha { get; set; }
        public string Descripcion { get; set; } = string.Empty;
        public string Estatus { get; set; } = string.Empty;
        
        public DateTime? FechaEnvio { get; set; }
        public DateTime? FechaColocacion { get; set; }
        public DateTime? FechaRechazo { get; set; }
        public string? PuestoOfrecido { get; set; }
        public decimal? Sueldo { get; set; }
        public string? EmpresaNombre { get; set; }
        public string? EmpresaRFC { get; set; }
        public string? ConsejeroCita { get; set; }
        public string? ConsejeroReporte { get; set; }
        public string? ConsejeroObservacion { get; set; }
        public int? CveAtencion { get; set; }
        public int? CveVacante { get; set; }
        public DateTime? FechaObservacion { get; set; }
        public string? HoraObservacion { get; set; }
        public string? OrigenAtencion { get; set; }
        public string? ConsejeroGenerador { get; set; }
    }
}
