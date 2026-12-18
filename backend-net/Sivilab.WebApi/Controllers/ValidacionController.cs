using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;
using Sivilab.Core.Interfaces;
using Sivilab.Core.DTOs.Buet;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ValidacionController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly IBuetIntegrationService _buetService;

        public ValidacionController(SivilabDbContext context, IBuetIntegrationService buetService)
        {
            _context = context;
            _buetService = buetService;
        }

        public class ToggleVerificacionRequest
        {
            public bool Verificada { get; set; }
            public string? CertificacionTipo { get; set; } // "BUET" | "BOLSA_INTERNA" | "REVOCAR"
        }

        public class UpdateOfertaEstatusRequest
        {
            public int Estatus { get; set; }
            public bool? PublicarBUE { get; set; }
        }

        public class ObservacionesOfertaRequest
        {
            public string Observaciones { get; set; } = string.Empty;
            public string? Usuario { get; set; }
        }

        public class ValidacionCandidatoDto
        {
            public int id { get; set; }
            public int cveSolicitante { get; set; }
            public string folioSILAP { get; set; } = "";
            public string nombre { get; set; } = "";
            public string paterno { get; set; } = "";
            public string materno { get; set; } = "";
            public string nombreCompleto { get; set; } = "";
            public string curp { get; set; } = "";
            public string rfc { get; set; } = "";
            public string email { get; set; } = "";
            public string telefono { get; set; } = "";
            public string direccion { get; set; } = "";
            public decimal? cp { get; set; }
            public string cveOcupacion { get; set; } = "";
            public decimal? cveEscolaridad { get; set; }
            public string noCandidato { get; set; } = "";
            public bool publicarBUE { get; set; }
            public string estatus { get; set; } = "A";
            public DateTime? fechaAlta { get; set; }
            public bool origenBuet { get; set; }
        }

        [HttpGet("resumen")]
        public async Task<IActionResult> GetResumenValidacion()
        {
            var hoy = DateTime.Today;

            var buetVacIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var buetVacJsons = new List<string>();
            var buetEmpIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var buetEmpRfcs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            try
            {
                var vIds = await _context.Database
                    .SqlQueryRaw<string>("SELECT DISTINCT CAST(IdBue AS VARCHAR(50)) AS Value FROM Bue_Vacantes_Pendientes WHERE Estatus = 'Incorporado' AND IdBue > 0")
                    .ToListAsync();
                foreach (var id in vIds) if (!string.IsNullOrWhiteSpace(id)) buetVacIds.Add(id.Trim());

                var vJsons = await _context.Database
                    .SqlQueryRaw<string>("SELECT ISNULL(JsonData, '') AS Value FROM Bue_Vacantes_Pendientes WHERE Estatus = 'Incorporado'")
                    .ToListAsync();
                buetVacJsons.AddRange(vJsons.Where(j => !string.IsNullOrWhiteSpace(j)));

                var eIds = await _context.Database
                    .SqlQueryRaw<string>("SELECT DISTINCT CAST(IdBue AS VARCHAR(50)) AS Value FROM Bue_Empresas_Pendientes WHERE Estatus = 'Incorporado' AND IdBue > 0")
                    .ToListAsync();
                foreach (var id in eIds) if (!string.IsNullOrWhiteSpace(id)) buetEmpIds.Add(id.Trim());

                var eRfcs = await _context.Database
                    .SqlQueryRaw<string>("SELECT DISTINCT LTRIM(RTRIM(RFC)) AS Value FROM Bue_Empresas_Pendientes WHERE Estatus = 'Incorporado' AND RFC IS NOT NULL AND LTRIM(RTRIM(RFC)) <> ''")
                    .ToListAsync();
                foreach (var r in eRfcs) if (!string.IsNullOrWhiteSpace(r)) buetEmpRfcs.Add(r.Trim());
            }
            catch { }

            // 1. Solo vacantes vigentes (Estatus 1, 7, 8, 9 o null y vigencia >= hoy o sin fecha de vencimiento)
            var vacantesRaw = await _context.Vacantes
                .Include(v => v.Empresa)
                .Where(v => (v.Estatus == 1 || v.Estatus == 7 || v.Estatus == 8 || v.Estatus == 9 || v.Estatus == null)
                         && (v.Vigencia == null || v.Vigencia >= hoy))
                .OrderByDescending(v => v.Fecha ?? v.Fecha_dt)
                .ThenByDescending(v => v.CveVacante)
                .Take(1000)
                .Select(v => new
                {
                    id = v.CveVacante,
                    cveVacante = v.CveVacante,
                    noVacante = !string.IsNullOrWhiteSpace(v.NoVacante) ? v.NoVacante : $"VAC-{v.CveVacante}",
                    rawNoVacante = v.NoVacante ?? "",
                    rawFolioSIISNE = v.FolioSIISNE ?? "",
                    folioSIISNE = !string.IsNullOrWhiteSpace(v.FolioSIISNE) ? v.FolioSIISNE : (!string.IsNullOrWhiteSpace(v.NoVacante) ? v.NoVacante : $"VAC-{v.CveVacante}"),
                    puestoOfrecido = v.PuestoOfrecido ?? "",
                    salario = v.Salario ?? 0,
                    noPlazas = v.NoPlazas ?? 1,
                    cveOcupacion = v.CveOcupacion,
                    cveEscolaridadMin = v.CveEscolaridadMin,
                    actividades = v.Actividades ?? "",
                    habilidades = v.Habilidades ?? "",
                    diasLaboralesTipo = v.DiasLaboralesTipo ?? "",
                    aclaracionesHorario = v.AclaracionesHorario ?? "",
                    observaciones = v.Observaciones ?? "",
                    vigencia = v.Vigencia,
                    estatus = v.Estatus ?? 1,
                    publicarBUE = v.PublicarBUE,
                    cveEmpresa = v.CveEmpresa,
                    empresaNombre = v.Empresa != null ? (v.Empresa.Nombre ?? "") : "",
                    empresaRfc = v.Empresa != null ? (v.Empresa.RFC ?? "") : "",
                    empresaFolioSIISNE = v.Empresa != null ? (v.Empresa.FolioSIISNE ?? "") : "",
                    empresaVerificada = v.Empresa != null && v.Empresa.PublicarBUE,
                    prestacionesLey = v.PrestacionesLey == 1,
                    fecha = v.Fecha ?? v.Fecha_dt
                })
                .ToListAsync();

            var empresaCertMap = new Dictionary<int, string>();
            try
            {
                var certRows = await _context.Database
                    .SqlQueryRaw<string>(@"
                        IF COL_LENGTH('dbo.CatEmpresa', 'CertificacionTipo') IS NOT NULL
                            SELECT CAST(CveEmpresa AS VARCHAR(20)) + '|' + CertificacionTipo AS Value
                            FROM dbo.CatEmpresa
                            WHERE CertificacionTipo IS NOT NULL AND CertificacionTipo <> ''
                        ELSE
                            SELECT CAST(NULL AS VARCHAR(50)) AS Value WHERE 1 = 0")
                    .ToListAsync();
                foreach (var row in certRows)
                {
                    if (string.IsNullOrWhiteSpace(row)) continue;
                    var parts = row.Split('|', 2);
                    if (parts.Length == 2 && int.TryParse(parts[0], out var empId))
                    {
                        empresaCertMap[empId] = parts[1].Trim().ToUpperInvariant();
                    }
                }
            }
            catch { }

            var maxPostMap = new Dictionary<int, int?>();
            try
            {
                var mpRows = await _context.Database
                    .SqlQueryRaw<string>(@"
                        IF COL_LENGTH('dbo.Vacantes', 'MaxPostulaciones') IS NOT NULL
                            SELECT CAST(CveVacante AS VARCHAR(20)) + '|' + CAST(MaxPostulaciones AS VARCHAR(20)) AS Value
                            FROM dbo.Vacantes
                            WHERE MaxPostulaciones IS NOT NULL AND MaxPostulaciones > 0
                        ELSE
                            SELECT CAST(NULL AS VARCHAR(50)) AS Value WHERE 1 = 0")
                    .ToListAsync();
                foreach (var row in mpRows)
                {
                    if (string.IsNullOrWhiteSpace(row)) continue;
                    var parts = row.Split('|', 2);
                    if (parts.Length == 2 && int.TryParse(parts[0], out var vid) && int.TryParse(parts[1], out var mp))
                    {
                        maxPostMap[vid] = mp;
                    }
                }
            }
            catch { }

            var ocupClasifMap = new Dictionary<int, int>();
            try
            {
                var detList = await _context.DetalleClasificacionOcupacion.AsNoTracking().ToListAsync();
                foreach (var d in detList) ocupClasifMap[d.CveDetalleClasificacion] = d.CveClasificacion;
            }
            catch { }

            var vacantes = vacantesRaw.Select(v =>
            {
                string? empCert = v.empresaVerificada
                    ? "BUET"
                    : (v.cveEmpresa.HasValue && empresaCertMap.TryGetValue(v.cveEmpresa.Value, out var ct) && ct == "BOLSA_INTERNA" ? "BOLSA_INTERNA" : null);
                int? cveClasif = v.cveOcupacion.HasValue && ocupClasifMap.TryGetValue((int)v.cveOcupacion.Value, out var cId) ? cId : (int?)null;
                return new
                {
                    v.id,
                    v.cveVacante,
                    v.noVacante,
                    v.folioSIISNE,
                    v.puestoOfrecido,
                    v.salario,
                    v.noPlazas,
                    cveOcupacion = v.cveOcupacion,
                    cveClasificacionOcupacion = cveClasif,
                    maxPostulaciones = maxPostMap.TryGetValue(v.cveVacante, out var mpVal) ? mpVal : (int?)null,
                    v.cveEscolaridadMin,
                    v.actividades,
                    v.habilidades,
                    v.diasLaboralesTipo,
                    v.aclaracionesHorario,
                    v.observaciones,
                    v.vigencia,
                    v.estatus,
                    v.publicarBUE,
                    v.cveEmpresa,
                    v.empresaNombre,
                    v.empresaRfc,
                    v.empresaFolioSIISNE,
                    v.empresaVerificada,
                    empresaCertificacionTipo = empCert,
                    v.prestacionesLey,
                    v.fecha,
                    origenBuet = (!string.IsNullOrWhiteSpace(v.rawFolioSIISNE) && buetVacIds.Contains(v.rawFolioSIISNE.Trim()))
                              || (!string.IsNullOrWhiteSpace(v.rawNoVacante) && buetVacJsons.Any(j => j.Contains(v.rawNoVacante.Trim(), StringComparison.OrdinalIgnoreCase)))
                };
            }).ToList();

            // 2. Todas las empresas registradas (para mostrar todas en validación de ofertas aunque tengan 0 vigentes)
            var empresasRaw = await _context.Empresas
                .OrderByDescending(e => e.Vacantes.Count(v => (v.Estatus == 1 || v.Estatus == 8 || v.Estatus == 7 || v.Estatus == 9 || v.Estatus == null) && (v.Vigencia == null || v.Vigencia >= hoy)))
                .ThenByDescending(e => e.CveEmpresa)
                .Take(2000)
                .Select(e => new
                {
                    id = e.CveEmpresa,
                    cveEmpresa = e.CveEmpresa,
                    nombre = e.Nombre ?? "",
                    rfc = e.RFC ?? "",
                    email = e.Email ?? "",
                    telefono = e.Telefono ?? "",
                    codigoPostal = e.CodigoPostal ?? "",
                    direccion = e.Direccion ?? "",
                    numExterior = e.NumExterior ?? "",
                    cveEstados = e.CveEstados,
                    cveMunicipios = e.CveMunicipios,
                    cveLocalidad = e.CveLocalidad,
                    cveActividad = e.CveActividad,
                    cveNoTrab = e.CveNoTrab,
                    psServicio = e.PSServicio ?? "",
                    puestoPSS = e.PuestoPSS ?? "",
                    entrevistador = e.Entrevistador ?? "",
                    puestoEntr = e.PuestoEntr ?? "",
                    horarioEntr = e.HorarioEntr ?? "",
                    diaEntr = e.DiaEntr ?? "",
                    folioSIISNE = e.FolioSIISNE ?? "",
                    noEmpresa = e.NoEmpresa ?? "",
                    publicarBUE = e.PublicarBUE,
                    totalVacantes = e.Vacantes.Count,
                    totalVacantesVigentes = e.Vacantes.Count(v => (v.Estatus == 1 || v.Estatus == 8 || v.Estatus == 7 || v.Estatus == 9 || v.Estatus == null) && (v.Vigencia == null || v.Vigencia >= hoy)),
                    totalVacantesVerificadas = e.Vacantes.Count(v => v.Estatus == 8 || v.PublicarBUE)
                })
                .ToListAsync();

            var empresas = empresasRaw.Select(e =>
            {
                string? certTipo = e.publicarBUE
                    ? "BUET"
                    : (empresaCertMap.TryGetValue(e.cveEmpresa, out var ct) && ct == "BOLSA_INTERNA" ? "BOLSA_INTERNA" : null);
                return new
                {
                    e.id,
                    e.cveEmpresa,
                    e.nombre,
                    e.rfc,
                    e.email,
                    e.telefono,
                    e.codigoPostal,
                    e.direccion,
                    e.numExterior,
                    e.cveEstados,
                    e.cveMunicipios,
                    e.cveLocalidad,
                    e.cveActividad,
                    e.cveNoTrab,
                    e.psServicio,
                    e.puestoPSS,
                    e.entrevistador,
                    e.puestoEntr,
                    e.horarioEntr,
                    e.diaEntr,
                    e.folioSIISNE,
                    e.noEmpresa,
                    e.publicarBUE,
                    certificacionTipo = certTipo,
                    e.totalVacantes,
                    e.totalVacantesVigentes,
                    e.totalVacantesVerificadas,
                    origenBuet = (!string.IsNullOrWhiteSpace(e.folioSIISNE) && buetEmpIds.Contains(e.folioSIISNE.Trim()))
                              || (!string.IsNullOrWhiteSpace(e.rfc) && buetEmpRfcs.Contains(e.rfc.Trim()))
                };
            }).ToList();

            var candidatos = await MapearCandidatosValidacionAsync(
                _context.Solicitantes
                    .OrderByDescending(s => s.CveSolicitante)
                    .Take(500));

            var totalEmpresas = empresas.Count;
            var empresasVerificadas = empresas.Count(e => e.publicarBUE);
            var totalVacantes = vacantes.Count;
            var vacantesVerificadas = vacantes.Count(v => v.estatus == 8 || v.publicarBUE);
            var plazasVerificadas = vacantes
                .Where(v => v.estatus == 8 || v.publicarBUE)
                .Sum(v => v.noPlazas > 0 ? v.noPlazas : 1);
            var totalPlazas = vacantes.Sum(v => v.noPlazas > 0 ? v.noPlazas : 1);
            var vacantesSoloColocacion = vacantes.Count(v => v.estatus == 7);
            var vacantesBolsaInterna = vacantes.Count(v => v.estatus == 9);
            var totalCandidatos = candidatos.Count;
            var candidatosVerificados = candidatos.Count(c => c.publicarBUE);

            return Ok(new
            {
                empresas,
                vacantes,
                candidatos,
                metricas = new
                {
                    totalEmpresas,
                    empresasVerificadas,
                    empresasPendientes = totalEmpresas - empresasVerificadas,
                    porcentajeEmpresasVerificadas = totalEmpresas > 0 ? (int)Math.Round((double)empresasVerificadas * 100 / totalEmpresas) : 0,

                    totalVacantes,
                    vacantesVerificadas,
                    plazasVerificadas,
                    totalPlazas,
                    vacantesSoloColocacion,
                    vacantesBolsaInterna,
                    vacantesVigentes = vacantes.Count(v => v.estatus == 1),
                    vacantesPendientes = totalVacantes - vacantesVerificadas,
                    porcentajeVacantesVerificadas = totalVacantes > 0 ? (int)Math.Round((double)vacantesVerificadas * 100 / totalVacantes) : 0,

                    totalCandidatos,
                    candidatosVerificados,
                    candidatosPendientes = totalCandidatos - candidatosVerificados,
                    porcentajeCandidatosVerificados = totalCandidatos > 0 ? (int)Math.Round((double)candidatosVerificados * 100 / totalCandidatos) : 0
                }
            });
        }

        [HttpGet("candidatos/buscar")]
        public async Task<IActionResult> BuscarCandidatos([FromQuery] string q = "")
        {
            var term = (q ?? "").Trim();
            if (string.IsNullOrWhiteSpace(term))
            {
                return Ok(Array.Empty<object>());
            }

            var hasId = int.TryParse(term, out var idNum);
            var query = _context.Solicitantes
                .AsNoTracking()
                .Where(s =>
                    (hasId && s.CveSolicitante == idNum)
                    || (s.FolioSiisne != null && s.FolioSiisne.Contains(term))
                    || (s.Folio != null && s.Folio.Contains(term))
                    || (s.Curp != null && s.Curp.Contains(term))
                    || (s.Email != null && s.Email.Contains(term))
                    || (s.Telefono != null && s.Telefono.Contains(term))
                    || (s.NoCandidato != null && s.NoCandidato.Contains(term))
                    || (((s.Nombre ?? "") + " " + (s.Paterno ?? "") + " " + (s.Materno ?? "")).Contains(term)))
                .OrderByDescending(s => s.CveSolicitante)
                .Take(100);

            var candidatos = await MapearCandidatosValidacionAsync(query);
            return Ok(candidatos);
        }

        private async Task<List<ValidacionCandidatoDto>> MapearCandidatosValidacionAsync(IQueryable<Solicitante> query)
        {
            var buetSolicitantesIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var buetSolicitantesCurps = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            try
            {
                var ids = await _context.Database
                    .SqlQueryRaw<string>("SELECT DISTINCT CAST(IdBue AS VARCHAR(50)) AS Value FROM Bue_Solicitantes_Pendientes WHERE Estatus = 'Incorporado' AND IdBue > 0")
                    .ToListAsync();
                foreach (var bId in ids)
                {
                    if (!string.IsNullOrWhiteSpace(bId)) buetSolicitantesIds.Add(bId.Trim());
                }

                var curps = await _context.Database
                    .SqlQueryRaw<string>("SELECT DISTINCT LTRIM(RTRIM(CURP)) AS Value FROM Bue_Solicitantes_Pendientes WHERE Estatus = 'Incorporado' AND CURP IS NOT NULL AND LTRIM(RTRIM(CURP)) <> ''")
                    .ToListAsync();
                foreach (var c in curps)
                {
                    if (!string.IsNullOrWhiteSpace(c)) buetSolicitantesCurps.Add(c.Trim());
                }
            }
            catch { }

            var candidatosRaw = await query
                .Select(s => new
                {
                    id = s.CveSolicitante,
                    cveSolicitante = s.CveSolicitante,
                    folioSILAP = s.FolioSiisne ?? s.Folio ?? "",
                    nombre = s.Nombre ?? "",
                    paterno = s.Paterno ?? "",
                    materno = s.Materno ?? "",
                    nombreCompleto = ((s.Nombre ?? "") + " " + (s.Paterno ?? "") + " " + (s.Materno ?? "")).Trim(),
                    curp = s.Curp ?? "",
                    rfc = s.Rfc ?? "",
                    email = s.Email ?? "",
                    telefono = s.Telefono ?? "",
                    direccion = s.Direccion ?? "",
                    cp = s.Cp,
                    cveOcupacion = s.CveOcupacion ?? "",
                    cveEscolaridad = s.CveEscolaridad,
                    noCandidato = s.NoCandidato ?? "",
                    publicarBUE = s.PublicarBUE,
                    estatus = s.Estatus ?? "A",
                    fechaAlta = s.Fecha_Alta
                })
                .ToListAsync();

            return candidatosRaw.Select(c => new ValidacionCandidatoDto
            {
                id = c.id,
                cveSolicitante = c.cveSolicitante,
                folioSILAP = c.folioSILAP,
                nombre = c.nombre,
                paterno = c.paterno,
                materno = c.materno,
                nombreCompleto = c.nombreCompleto,
                curp = c.curp,
                rfc = c.rfc,
                email = c.email,
                telefono = c.telefono,
                direccion = c.direccion,
                cp = c.cp,
                cveOcupacion = c.cveOcupacion,
                cveEscolaridad = c.cveEscolaridad,
                noCandidato = c.noCandidato,
                publicarBUE = c.publicarBUE,
                estatus = c.estatus,
                fechaAlta = c.fechaAlta,
                origenBuet = (!string.IsNullOrWhiteSpace(c.folioSILAP) && buetSolicitantesIds.Contains(c.folioSILAP.Trim()))
                          || (!string.IsNullOrWhiteSpace(c.curp) && buetSolicitantesCurps.Contains(c.curp.Trim()))
            }).ToList();
        }

        private string GetUsuarioValidador() =>
            User.FindFirst(ClaimTypes.Name)?.Value
            ?? User.FindFirst("nombre")?.Value
            ?? User.FindFirst("name")?.Value
            ?? User.Identity?.Name
            ?? User.FindFirst(ClaimTypes.Email)?.Value
            ?? "Consejero SIVILAB";

        private async Task<string?> GetEmpresaCertificacionTipoAsync(CatEmpresa? empresa)
        {
            if (empresa == null) return null;
            if (empresa.PublicarBUE) return "BUET";
            try
            {
                var pId = new Microsoft.Data.SqlClient.SqlParameter("@Id", empresa.CveEmpresa);
                var vals = await _context.Database
                    .SqlQueryRaw<string>(@"
                        IF COL_LENGTH('dbo.CatEmpresa', 'CertificacionTipo') IS NOT NULL
                            SELECT ISNULL(CertificacionTipo, '') AS Value FROM dbo.CatEmpresa WHERE CveEmpresa = @Id
                        ELSE
                            SELECT '' AS Value", pId)
                    .ToListAsync();
                var s = vals.FirstOrDefault()?.Trim().ToUpperInvariant();
                if (s == "BOLSA_INTERNA") return "BOLSA_INTERNA";
                if (s == "BUET") return "BUET";
            }
            catch { }
            return null;
        }

        private async Task SaveEmpresaCertificacionTipoAsync(int cveEmpresa, string? certTipo)
        {
            try
            {
                var pId = new Microsoft.Data.SqlClient.SqlParameter("@Id", cveEmpresa);
                var pTipo = new Microsoft.Data.SqlClient.SqlParameter("@Tipo", (object?)certTipo ?? DBNull.Value);
                await _context.Database.ExecuteSqlRawAsync(@"
                    IF COL_LENGTH('dbo.CatEmpresa', 'CertificacionTipo') IS NOT NULL
                        UPDATE dbo.CatEmpresa SET CertificacionTipo = @Tipo WHERE CveEmpresa = @Id;", pId, pTipo);
            }
            catch { }
        }

        private int? GetUsuarioIdClaim()
        {
            var raw = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(raw, out var uid) ? uid : null;
        }

        private async Task RegistrarMovimientoCertificacionAsync(
            string tipoEntidad,
            int entidadId,
            string? nombreEntidad,
            string? empresaNombre,
            string certificacion)
        {
            try
            {
                var conn = _context.Database.GetDbConnection();
                var shouldClose = conn.State != System.Data.ConnectionState.Open;
                if (shouldClose) await conn.OpenAsync();
                try
                {
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = "dbo.sp_Certificacion_RegistrarMovimiento";
                    cmd.CommandType = System.Data.CommandType.StoredProcedure;

                    void AddParam(string name, object? val)
                    {
                        var p = cmd.CreateParameter();
                        p.ParameterName = name;
                        p.Value = val ?? DBNull.Value;
                        cmd.Parameters.Add(p);
                    }

                    AddParam("@TipoEntidad", tipoEntidad);
                    AddParam("@EntidadId", entidadId);
                    AddParam("@NombreEntidad", nombreEntidad ?? $"{tipoEntidad} #{entidadId}");
                    AddParam("@EmpresaNombre", empresaNombre);
                    AddParam("@Certificacion", certificacion);
                    AddParam("@CveUser", GetUsuarioIdClaim());
                    AddParam("@UsuarioValidador", GetUsuarioValidador());

                    await cmd.ExecuteNonQueryAsync();
                }
                finally
                {
                    if (shouldClose) await conn.CloseAsync();
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error al registrar historial de certificación ({tipoEntidad} #{entidadId}): {ex.Message}");
            }
        }

        [HttpGet("reporte-certificaciones")]
        public async Task<IActionResult> GetReporteCertificaciones(
            [FromQuery] string? tipoEntidad = null,
            [FromQuery] string? certificacion = null,
            [FromQuery] string? busqueda = null,
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int top = 500)
        {
            try
            {
                var items = new List<object>();
                var conn = _context.Database.GetDbConnection();
                var shouldClose = conn.State != System.Data.ConnectionState.Open;
                if (shouldClose) await conn.OpenAsync();
                try
                {
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = "dbo.sp_Admin_ReporteCertificaciones";
                    cmd.CommandType = System.Data.CommandType.StoredProcedure;

                    void AddParam(string name, object? val)
                    {
                        var p = cmd.CreateParameter();
                        p.ParameterName = name;
                        p.Value = val ?? DBNull.Value;
                        cmd.Parameters.Add(p);
                    }

                    AddParam("@TipoEntidad", string.IsNullOrWhiteSpace(tipoEntidad) ? null : tipoEntidad);
                    AddParam("@Certificacion", string.IsNullOrWhiteSpace(certificacion) ? null : certificacion);
                    AddParam("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda);
                    AddParam("@FechaInicio", fechaInicio?.Date);
                    AddParam("@FechaFin", fechaFin?.Date);
                    AddParam("@Top", top);

                    using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        items.Add(new
                        {
                            id = reader["Id"] != DBNull.Value ? Convert.ToInt32(reader["Id"]) : 0,
                            tipoEntidad = reader["TipoEntidad"]?.ToString() ?? "",
                            entidadId = reader["EntidadId"] != DBNull.Value ? Convert.ToInt32(reader["EntidadId"]) : 0,
                            nombreEntidad = reader["NombreEntidad"]?.ToString() ?? "",
                            empresaNombre = reader["EmpresaNombre"]?.ToString() ?? "",
                            certificacion = reader["Certificacion"]?.ToString() ?? "",
                            accion = reader["Accion"]?.ToString() ?? "",
                            cveUser = reader["CveUser"] != DBNull.Value ? Convert.ToInt32(reader["CveUser"]) : (int?)null,
                            usuarioValidador = reader["UsuarioValidador"]?.ToString() ?? "Sistema",
                            fechaRegistro = reader["FechaRegistro"] != DBNull.Value ? Convert.ToDateTime(reader["FechaRegistro"]) : DateTime.Now
                        });
                    }
                }
                finally
                {
                    if (shouldClose) await conn.CloseAsync();
                }

                return Ok(items);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = $"Error al consultar el reporte de certificaciones: {ex.Message}" });
            }
        }

        [HttpPut("empresa/{id}/verificar")]
        public async Task<IActionResult> ToggleVerificarEmpresa(int id, [FromBody] ToggleVerificacionRequest request)
        {
            var empresa = await _context.Empresas.FirstOrDefaultAsync(e => e.CveEmpresa == id);
            if (empresa == null) return NotFound(new { error = "Empresa no encontrada." });

            var tipoRaw = request.CertificacionTipo?.Trim().ToUpperInvariant();
            string? targetTipo = tipoRaw switch
            {
                "BUET" => "BUET",
                "BOLSA_INTERNA" => "BOLSA_INTERNA",
                "REVOCAR" => null,
                _ => request.Verificada ? "BUET" : null
            };

            empresa.PublicarBUE = targetTipo == "BUET";
            await _context.SaveChangesAsync();
            await SaveEmpresaCertificacionTipoAsync(empresa.CveEmpresa, targetTipo);
            await RegistrarMovimientoCertificacionAsync(
                "EMPRESA",
                empresa.CveEmpresa,
                empresa.Nombre,
                empresa.Nombre,
                targetTipo ?? "REVOCADA");

            int idBuzon = 0;
            BuetEnvioResultadoDto? envioMicroservicio = null;

            if (targetTipo == "BUET")
            {
                idBuzon = await _buetService.RegistrarEmpresaEnBuzonAsync(empresa, GetUsuarioValidador());
                envioMicroservicio = await _buetService.EnviarEmpresaDirectaAlMicroservicioAsync(empresa.CveEmpresa);
            }

            return Ok(new 
            { 
                success = true, 
                verificada = empresa.PublicarBUE,
                certificacionTipo = targetTipo,
                idBuzon,
                envioMicroservicio,
                message = targetTipo == "BUET"
                    ? (envioMicroservicio?.Exitoso == true 
                        ? $"Empresa certificada en BUET y entregada al Microservicio BUET (Evento #{envioMicroservicio.RemoteId})." 
                        : $"Empresa certificada en BUET en SIVILAB. {envioMicroservicio?.Mensaje}")
                    : targetTipo == "BOLSA_INTERNA"
                        ? "Empresa certificada para Bolsa Interna SIVILAB (no se envía a BUET)."
                        : "Certificación de empresa revocada." 
            });
        }

        [HttpPost("empresa/{id}/enviar-microservicio")]
        public async Task<IActionResult> EnviarEmpresaAlMicroservicio(int id)
        {
            var resultado = await _buetService.EnviarEmpresaDirectaAlMicroservicioAsync(id);
            return Ok(resultado);
        }

        [HttpPost("vacante/{id}/enviar-microservicio")]
        public async Task<IActionResult> EnviarVacanteAlMicroservicio(int id)
        {
            var resultado = await _buetService.EnviarVacanteDirectaAlMicroservicioAsync(id);
            return Ok(resultado);
        }

        [HttpPost("candidato/{id}/enviar-microservicio")]
        public async Task<IActionResult> EnviarCandidatoAlMicroservicio(int id)
        {
            var resultado = await _buetService.EnviarCandidatoDirectoAlMicroservicioAsync(id);
            return Ok(resultado);
        }

        [HttpPost("postulacion/{id}/enviar-microservicio")]
        public async Task<IActionResult> EnviarPostulacionAlMicroservicio(int id, [FromQuery] string? estatus = null, [FromQuery] string? motivoRechazo = null)
        {
            var resultado = await _buetService.EnviarEstadoPostulacionAlMicroservicioAsync(id, estatus, motivoRechazo);
            return Ok(resultado);
        }

        [HttpPut("vacante/{id}/estatus")]
        public async Task<IActionResult> UpdateOfertaEstatus(int id, [FromBody] UpdateOfertaEstatusRequest request)
        {
            var vacante = await _context.Vacantes.Include(v => v.Empresa).FirstOrDefaultAsync(v => v.CveVacante == id);
            if (vacante == null) return NotFound(new { error = "Oferta de empleo no encontrada." });

            // Validar reglas 3 y 4 según certificación de la empresa
            if (request.Estatus == 7 || request.Estatus == 8 || request.Estatus == 9)
            {
                var empCert = await GetEmpresaCertificacionTipoAsync(vacante.Empresa);
                if (empCert == null)
                {
                    return BadRequest(new { error = "La empresa a la que pertenece la oferta debe estar certificada (BUET o Bolsa Interna) antes de certificar sus ofertas." });
                }
                if (empCert == "BUET" && request.Estatus != 8 && request.Estatus != 7)
                {
                    return BadRequest(new { error = "Para una empresa certificada en BUET, la oferta solo puede certificarse como BUET (8) o Solo Colocación (7)." });
                }
                if (empCert == "BOLSA_INTERNA" && request.Estatus != 7)
                {
                    return BadRequest(new { error = "Para una empresa certificada en Bolsa Interna, la oferta solo puede certificarse como Solo Colocación (7)." });
                }
            }

            // Solo la certificación BUET (Estatus 8) se envía al Buzón SIVILAB; Solo Colocación (7), Bolsa Interna (9) y Revocación (1) no.
            bool debePublicarBUE = request.Estatus == 8;

            vacante.Estatus = request.Estatus;
            vacante.PublicarBUE = debePublicarBUE;

            await _context.SaveChangesAsync();

            var certOfertaLabel = request.Estatus switch
            {
                8 => "BUET",
                7 => "SOLO_COLOCACION",
                9 => "BOLSA_INTERNA",
                1 => "REVOCADA",
                _ => $"ESTATUS_{request.Estatus}"
            };
            await RegistrarMovimientoCertificacionAsync(
                "OFERTA",
                vacante.CveVacante,
                vacante.PuestoOfrecido,
                vacante.Empresa?.Nombre,
                certOfertaLabel);

            int idBuzon = 0;
            if (debePublicarBUE)
            {
                idBuzon = await _buetService.RegistrarVacanteEnBuzonAsync(vacante, GetUsuarioValidador());
            }

            return Ok(new
            {
                success = true,
                estatus = vacante.Estatus,
                publicarBUE = vacante.PublicarBUE,
                idBuzon,
                message = request.Estatus == 8 
                    ? "Oferta certificada para BUET con Sello Oficial y enviada al Buzón SIVILAB." 
                    : request.Estatus == 7 
                        ? "Oferta certificada como Solo Colocación SNE." 
                        : request.Estatus == 9
                            ? "Oferta certificada para Bolsa Interna SIVILAB."
                            : request.Estatus == 1
                                ? "Certificación revocada. La oferta regresó a estatus Vigente."
                                : "Estatus de oferta actualizado."
            });
        }

        [HttpPut("vacante/{id}/observaciones")]
        public async Task<IActionResult> GuardarObservacionesOferta(int id, [FromBody] ObservacionesOfertaRequest request)
        {
            var vacante = await _context.Vacantes.FirstOrDefaultAsync(v => v.CveVacante == id);
            if (vacante == null) return NotFound(new { error = "Oferta de empleo no encontrada." });

            var nuevaObs = request?.Observaciones?.Trim();
            if (string.IsNullOrWhiteSpace(nuevaObs))
            {
                return BadRequest(new { error = "Escribe una observación para agregar al seguimiento." });
            }

            var autor = User.FindFirst(ClaimTypes.Name)?.Value
                ?? User.FindFirst("nombre")?.Value
                ?? User.FindFirst("name")?.Value
                ?? User.Identity?.Name
                ?? (!string.IsNullOrWhiteSpace(request?.Usuario) ? request.Usuario.Trim() : null)
                ?? User.FindFirst(ClaimTypes.Email)?.Value
                ?? "Usuario SIVILAB";

            var fechaHora = DateTime.Now.ToString("dd/MM/yyyy HH:mm");
            var entrada = $"[{fechaHora} - {autor}] {nuevaObs}";

            var existentes = vacante.Observaciones?.Trim();
            var acumuladas = string.IsNullOrWhiteSpace(existentes)
                ? entrada
                : $"{existentes}\n{entrada}";

            try
            {
                await _context.Database.ExecuteSqlRawAsync(
                    "EXEC sp_Validacion_GuardarObservacionesOferta @p0, @p1",
                    id, acumuladas);
            }
            catch
            {
                vacante.Observaciones = acumuladas;
                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                success = true,
                id,
                observaciones = acumuladas,
                message = "Observación agregada al historial de seguimiento."
            });
        }

        [HttpPut("candidato/{id}/verificar")]
        public async Task<IActionResult> ToggleVerificarCandidato(int id, [FromBody] ToggleVerificacionRequest request)
        {
            var solicitante = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == id);
            if (solicitante == null) return NotFound(new { error = "Candidato no encontrado." });

            solicitante.PublicarBUE = request.Verificada;
            await _context.SaveChangesAsync();

            var nombreCandidato = string.Join(" ", new[] { solicitante.Nombre, solicitante.Paterno, solicitante.Materno }
                .Where(s => !string.IsNullOrWhiteSpace(s)));
            await RegistrarMovimientoCertificacionAsync(
                "CANDIDATO",
                solicitante.CveSolicitante,
                nombreCandidato,
                null,
                request.Verificada ? "BUET" : "REVOCADA");

            int idBuzon = 0;
            if (request.Verificada)
            {
                idBuzon = await _buetService.RegistrarSolicitanteEnBuzonAsync(solicitante, GetUsuarioValidador());
            }

            return Ok(new 
            { 
                success = true, 
                verificada = solicitante.PublicarBUE, 
                idBuzon,
                message = request.Verificada 
                    ? "Candidato verificado oficialmente y enviado al Buzón BUET para interoperabilidad." 
                    : "Verificación de candidato revocada." 
            });
        }

        public class EnviarBuzonLoteRequest
        {
            public string Tipo { get; set; } = string.Empty;
            public List<int> Ids { get; set; } = new();
        }

        [HttpPost("enviar-buzon-lote")]
        public async Task<IActionResult> EnviarLoteAlBuzon([FromBody] EnviarBuzonLoteRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Tipo) || request.Ids == null || request.Ids.Count == 0)
            {
                return BadRequest(new { success = false, message = "Debe seleccionar un tipo y al menos un registro." });
            }

            var tipo = request.Tipo.Trim().ToUpperInvariant();
            var distinctIds = request.Ids.Distinct().ToList();
            int procesados = 0;

            if (tipo == "EMPRESA")
            {
                var empresas = await _context.Empresas
                    .Where(e => distinctIds.Contains(e.CveEmpresa))
                    .ToListAsync();

                foreach (var emp in empresas)
                {
                    emp.PublicarBUE = true;
                }
                await _context.SaveChangesAsync();

                var validadoPor = GetUsuarioValidador();
                foreach (var emp in empresas)
                {
                    await _buetService.RegistrarEmpresaEnBuzonAsync(emp, validadoPor);
                    procesados++;
                }
            }
            else if (tipo == "VACANTE")
            {
                var vacantes = await _context.Vacantes
                    .Include(v => v.Empresa)
                    .Where(v => distinctIds.Contains(v.CveVacante))
                    .ToListAsync();

                var empresasRegistradas = new HashSet<int>();
                foreach (var vac in vacantes)
                {
                    vac.Estatus = 8;
                    vac.PublicarBUE = true;
                    if (vac.Empresa != null && !vac.Empresa.PublicarBUE)
                    {
                        vac.Empresa.PublicarBUE = true;
                    }
                }
                await _context.SaveChangesAsync();

                var validadoPor = GetUsuarioValidador();
                foreach (var vac in vacantes)
                {
                    if (vac.Empresa != null && empresasRegistradas.Add(vac.Empresa.CveEmpresa))
                    {
                        await _buetService.RegistrarEmpresaEnBuzonAsync(vac.Empresa, validadoPor);
                    }
                    await _buetService.RegistrarVacanteEnBuzonAsync(vac, validadoPor);
                    procesados++;
                }
            }
            else if (tipo == "CANDIDATO" || tipo == "SOLICITANTE")
            {
                var solicitantes = await _context.Solicitantes
                    .Where(s => distinctIds.Contains(s.CveSolicitante))
                    .ToListAsync();

                foreach (var sol in solicitantes)
                {
                    sol.PublicarBUE = true;
                }
                await _context.SaveChangesAsync();

                var validadoPor = GetUsuarioValidador();
                foreach (var sol in solicitantes)
                {
                    await _buetService.RegistrarSolicitanteEnBuzonAsync(sol, validadoPor);
                    procesados++;
                }
            }
            else
            {
                return BadRequest(new { success = false, message = "Tipo no válido. Use EMPRESA, VACANTE o CANDIDATO." });
            }

            return Ok(new
            {
                success = true,
                procesados,
                message = $"{procesados} registro(s) validados y enviados al Buzón SIVILAB."
            });
        }
    }
}
