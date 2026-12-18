using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Infrastructure.Data;
using Sivilab.Core.Entities;
using Sivilab.Core.Services;
using System.Security.Claims;
using System.Linq;
using System.Threading.Tasks;
using System.Collections.Generic;
using System;
using Microsoft.Data.SqlClient;
using Dapper;

namespace Sivilab.WebApi.Controllers
{
    public class AlertaSistemaDto
    {
        public string Id { get; set; } = "";
        public string Tipo { get; set; } = "";
        public string Categoria { get; set; } = "";
        public string Severidad { get; set; } = "MEDIA"; // CRITICA, ALTA, MEDIA, INFO
        public int IdReferencia { get; set; }
        public int? IdSecundario { get; set; }
        public string Titulo { get; set; } = "";
        public string? Subtitulo { get; set; }
        public string? Detalle { get; set; }
        public string? PersonaNombre { get; set; }
        public string? PersonaCurp { get; set; }
        public string? PersonaEmail { get; set; }
        public string? PersonaTelefono { get; set; }
        public string? EmpresaNombre { get; set; }
        public string? Puesto { get; set; }
        public DateTime? FechaEvento { get; set; }
        public int? DiasTranscurridos { get; set; }
        public int? CveVacante { get; set; }
        public string? ConsejeroResponsable { get; set; }
        public string AccionSugerida { get; set; } = "";
    }

    public class EnviarGuiaPsicometriaRequest
    {
        public int SeekerId { get; set; }
        public string? Email { get; set; }
        public string? TipoPrueba { get; set; }
    }

    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class NotificacionesController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly IEmailService _emailService;
        private readonly string _connectionString;

        public NotificacionesController(SivilabDbContext context, IEmailService emailService, IConfiguration configuration)
        {
            _context = context;
            _emailService = emailService;
            _connectionString = configuration.GetConnectionString("DefaultConnection") 
                ?? _context.Database.GetConnectionString() 
                ?? "";
        }

        [HttpGet("consejeros")]
        public async Task<IActionResult> GetNotificacionesConsejero()
        {
            var (targetCveUser, _, _) = ResolveTargetUser(null);
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int? effectiveUserId = targetCveUser;
            if (!effectiveUserId.HasValue && !string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int uid))
            {
                effectiveUserId = uid;
            }

            if (!effectiveUserId.HasValue)
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            var notifs = await _context.NotificacionesConsejeros
                .Where(n => n.CveUser == effectiveUserId.Value)
                .OrderByDescending(n => n.Fecha)
                .Take(50)
                .ToListAsync();

            return Ok(notifs);
        }

        [HttpPut("consejeros/{id}/leer")]
        public async Task<IActionResult> MarcarLeida(int id)
        {
            var (targetCveUser, _, _) = ResolveTargetUser(null);
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int? effectiveUserId = targetCveUser;
            if (!effectiveUserId.HasValue && !string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int uid))
            {
                effectiveUserId = uid;
            }

            if (!effectiveUserId.HasValue)
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            try
            {
                using var conn = new SqlConnection(_connectionString);
                await conn.ExecuteAsync("EXEC dbo.sp_MarcarNotificacionLeida @Id, @CveUser", new { Id = id, CveUser = effectiveUserId.Value });
                return Ok(new { message = "Notificación marcada como leída." });
            }
            catch
            {
                var notif = await _context.NotificacionesConsejeros
                    .FirstOrDefaultAsync(n => n.Id == id && (n.CveUser == effectiveUserId.Value || targetCveUser == null));

                if (notif == null)
                {
                    return NotFound(new { error = "Notificación no encontrada." });
                }

                notif.Leida = true;
                await _context.SaveChangesAsync();

                return Ok(new { message = "Notificación marcada como leída." });
            }
        }

        [HttpPut("consejeros/leer-todas")]
        public async Task<IActionResult> MarcarTodasLeidas()
        {
            var (targetCveUser, _, _) = ResolveTargetUser(null);
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int? effectiveUserId = targetCveUser;
            if (!effectiveUserId.HasValue && !string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int uid))
            {
                effectiveUserId = uid;
            }

            if (!effectiveUserId.HasValue)
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            try
            {
                using var conn = new SqlConnection(_connectionString);
                await conn.ExecuteAsync("EXEC dbo.sp_MarcarTodasNotificacionesLeidas @CveUser", new { CveUser = effectiveUserId.Value });
                return Ok(new { message = "Todas las notificaciones fueron marcadas como leídas." });
            }
            catch
            {
                var unreadNotifs = await _context.NotificacionesConsejeros
                    .Where(n => n.CveUser == effectiveUserId.Value && !n.Leida)
                    .ToListAsync();

                foreach (var n in unreadNotifs)
                {
                    n.Leida = true;
                }

                await _context.SaveChangesAsync();
                return Ok(new { message = "Todas las notificaciones fueron marcadas como leídas.", count = unreadNotifs.Count });
            }
        }

        private (int? targetCveUser, string? targetUserName, bool isAdmin) ResolveTargetUser(int? requestedConsejeroId)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var asociadoIdClaim = User.FindFirst("AsociadoId")?.Value;
            var roleClaim = User.FindFirst(ClaimTypes.Role)?.Value ?? User.FindFirst("rol")?.Value ?? User.FindFirst("userType")?.Value;
            var userNameClaim = User.FindFirst(ClaimTypes.Name)?.Value ?? User.FindFirst("userName")?.Value;

            bool isAdmin = roleClaim?.Equals("ADMINISTRADOR", StringComparison.OrdinalIgnoreCase) == true 
                        || roleClaim?.Equals("ADMIN", StringComparison.OrdinalIgnoreCase) == true;

            if (isAdmin)
            {
                return (requestedConsejeroId, null, true);
            }

            int? cveUser = null;
            if (!string.IsNullOrEmpty(asociadoIdClaim) && int.TryParse(asociadoIdClaim, out int asocId))
            {
                cveUser = asocId;
            }
            else if (!string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int uid))
            {
                cveUser = uid;
            }

            return (cveUser, userNameClaim, false);
        }

        private (DateTime fInicio, DateTime fFin) ResolveDateRange(string? periodo, string? mes, DateTime? fechaInicio, DateTime? fechaFin)
        {
            var hoy = DateTime.Today;
            if (periodo?.ToUpper() == "HOY")
            {
                return (hoy, hoy);
            }
            if (!string.IsNullOrWhiteSpace(mes) && DateTime.TryParse($"{mes}-01", out var parsedM))
            {
                var start = new DateTime(parsedM.Year, parsedM.Month, 1);
                return (start, start.AddMonths(1).AddDays(-1));
            }
            if (fechaInicio.HasValue && fechaFin.HasValue)
            {
                return (fechaInicio.Value.Date, fechaFin.Value.Date);
            }
            if (periodo?.ToUpper() == "HISTORICO")
            {
                return (new DateTime(2000, 1, 1), hoy.AddYears(1));
            }

            // Default: Mes en curso
            var curStart = new DateTime(hoy.Year, hoy.Month, 1);
            return (curStart, curStart.AddMonths(1).AddDays(-1));
        }

        [HttpGet("resumen-alertas")]
        public async Task<IActionResult> GetResumenAlertas(
            [FromQuery] string? periodo,
            [FromQuery] string? mes,
            [FromQuery] DateTime? fechaInicio,
            [FromQuery] DateTime? fechaFin,
            [FromQuery] int? consejeroId)
        {
            var (targetCveUser, targetUserName, isAdmin) = ResolveTargetUser(consejeroId);
            var (fInicio, fFin) = ResolveDateRange(periodo, mes, fechaInicio, fechaFin);
            var hoy = DateTime.Today;

            // Intento 1: Stored Procedure dbo.sp_ObtenerResumenNotificaciones
            try
            {
                using var conn = new SqlConnection(_connectionString);
                var spResumen = await conn.QueryFirstOrDefaultAsync<dynamic>(
                    "EXEC dbo.sp_ObtenerResumenNotificaciones @CveUser, @FechaInicio, @FechaFin",
                    new { CveUser = targetCveUser, FechaInicio = fInicio, FechaFin = fFin }
                );

                if (spResumen != null)
                {
                    int realPsico = 0;
                    try
                    {
                        realPsico = await conn.ExecuteScalarAsync<int>(
                            @"SELECT COUNT(DISTINCT p.CveSolicitante) 
                              FROM BuscadorPsicometria p
                              WHERE CAST(p.FechaRegistro AS DATE) >= @fInicio AND CAST(p.FechaRegistro AS DATE) <= @fFin
                                AND (@targetUser IS NULL OR p.EvaluadorUser = @targetUser)
                                AND (p.PuntajesJson IS NULL OR p.PuntajesJson NOT LIKE '%correoGuiaEnviado%true%')
                                AND NOT EXISTS (
                                    SELECT 1 FROM NotificacionConsejero nc 
                                    WHERE nc.Enlace LIKE 'GUIA_PSICO_ENVIADA_%' AND nc.CveUser = p.CveSolicitante
                                )",
                            new { fInicio, fFin, targetUser = targetUserName }
                        );
                    }
                    catch
                    {
                        realPsico = (int)spResumen.PsicometriaCount;
                    }

                    int unreadNotifCount = 0;
                    if (targetCveUser.HasValue)
                    {
                        unreadNotifCount = await _context.NotificacionesConsejeros
                            .CountAsync(n => n.CveUser == targetCveUser.Value && !n.Leida);
                    }

                    int total = (int)spResumen.CitasVencidas + (int)spResumen.PostulacionesSinSeg + (int)spResumen.OfertasSinPostulantes + realPsico;

                    return Ok(new
                    {
                        citasVencidas = (int)spResumen.CitasVencidas,
                        postulacionesSinSeg = (int)spResumen.PostulacionesSinSeg,
                        ofertasSinPostulantes = (int)spResumen.OfertasSinPostulantes,
                        psicometriaCount = realPsico,
                        notificacionesNoLeidas = unreadNotifCount,
                        totalAlertas = total + unreadNotifCount,
                        esAdmin = isAdmin,
                        consejeroId = targetCveUser,
                        fechaInicio = fInicio.ToString("yyyy-MM-dd"),
                        fechaFin = fFin.ToString("yyyy-MM-dd")
                    });
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notificaciones] sp_ObtenerResumenNotificaciones fallback a EF: {ex.Message}");
            }

            // Fallback directo con EF Core
            var citasVencidas = await _context.AtencionesSolicitante
                .Where(a => a.Fecha.HasValue && a.Fecha.Value.Date < hoy && 
                            a.Fecha.Value.Date >= fInicio && a.Fecha.Value.Date <= fFin && 
                            a.CveEstatusCita == 1 &&
                            (targetCveUser == null || a.CveUser == targetCveUser || (targetUserName != null && a.Consejera == targetUserName)))
                .CountAsync();

            var limiteSeg = hoy.AddDays(-5);
            var postulacionesSinSeg = await _context.EnvioSeguimientos
                .Where(e => e.FechaEnvio.HasValue && e.FechaEnvio.Value.Date >= fInicio && e.FechaEnvio.Value.Date <= fFin &&
                            e.FechaEnvio <= limiteSeg &&
                            e.FechaCol == null && e.FechaRechazo == null && e.FechaCancelado == null &&
                            (e.Colocado == null || e.Colocado == "" || e.Colocado == "0") &&
                            (e.Rechazado == null || e.Rechazado == "" || e.Rechazado == "0") &&
                            (e.Cancelado == null || e.Cancelado == "" || e.Cancelado == "0") &&
                            (targetCveUser == null || e.CveConsejeroEnvio == targetCveUser.ToString() || (targetUserName != null && e.CveConsejeroEnvio == targetUserName)))
                .CountAsync();

            var ofertasSinPostulantes = await _context.Vacantes
                .Where(v => v.Estatus == 1 && v.Vigencia >= hoy &&
                            v.Vigencia.Value.Date >= fInicio && v.Vigencia.Value.Date <= fFin &&
                            !_context.EnvioSeguimientos.Any(e => e.CveVacante == v.CveVacante))
                .CountAsync();

            int psicometriaCount = 0;
            try
            {
                using var conn = new SqlConnection(_connectionString);
                psicometriaCount = await conn.ExecuteScalarAsync<int>(
                    @"SELECT COUNT(DISTINCT p.CveSolicitante) 
                      FROM BuscadorPsicometria p
                      WHERE CAST(p.FechaRegistro AS DATE) >= @fInicio AND CAST(p.FechaRegistro AS DATE) <= @fFin
                        AND (@targetUser IS NULL OR p.EvaluadorUser = @targetUser)
                        AND (p.PuntajesJson IS NULL OR p.PuntajesJson NOT LIKE '%correoGuiaEnviado%true%')
                        AND NOT EXISTS (
                            SELECT 1 FROM NotificacionConsejero nc 
                            WHERE nc.Enlace LIKE 'GUIA_PSICO_ENVIADA_%' AND nc.CveUser = p.CveSolicitante
                        )",
                    new { fInicio, fFin, targetUser = targetUserName }
                );
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notificaciones] Error contando psicometria: {ex.Message}");
            }

            return Ok(new
            {
                citasVencidas,
                postulacionesSinSeg,
                ofertasSinPostulantes,
                psicometriaCount,
                totalAlertas = citasVencidas + postulacionesSinSeg + ofertasSinPostulantes + psicometriaCount,
                esAdmin = isAdmin,
                consejeroId = targetCveUser,
                fechaInicio = fInicio.ToString("yyyy-MM-dd"),
                fechaFin = fFin.ToString("yyyy-MM-dd")
            });
        }

        [HttpGet("alertas-sistema")]
        public async Task<IActionResult> GetAlertasSistema(
            [FromQuery] string? tipo,
            [FromQuery] string? periodo,
            [FromQuery] string? mes,
            [FromQuery] DateTime? fechaInicio,
            [FromQuery] DateTime? fechaFin,
            [FromQuery] int? consejeroId,
            [FromQuery] string? consejero,
            [FromQuery] int top = 100)
        {
            var (targetCveUser, targetUserName, isAdmin) = ResolveTargetUser(consejeroId);
            var (fInicio, fFin) = ResolveDateRange(periodo, mes, fechaInicio, fechaFin);
            var hoy = DateTime.Today;
            var listado = new List<AlertaSistemaDto>();
            int limit = top > 0 ? Math.Min(top, 200) : 100;

            // Intento 1: Stored Procedure sp_ObtenerNotificacionesSistema con todos los parámetros
            try
            {
                using var conn = new SqlConnection(_connectionString);
                var spResult = (await conn.QueryAsync<AlertaSistemaDto>(
                    "EXEC dbo.sp_ObtenerNotificacionesSistema @CveUser, @TipoFiltro, @Top, @FechaInicio, @FechaFin",
                    new { 
                        CveUser = targetCveUser, 
                        TipoFiltro = string.IsNullOrWhiteSpace(tipo) ? "ALL" : tipo.ToUpper(), 
                        Top = limit, 
                        FechaInicio = fInicio, 
                        FechaFin = fFin 
                    }
                )).ToList();

                if (spResult != null)
                {
                    var sentSeekers = await ObtenerSeekerIdsGuiaEnviadaAsync(conn);
                    if (sentSeekers.Count > 0)
                    {
                        spResult = spResult.Where(r => 
                            (r.Tipo != "PSICOMETRIA_ASIGNADA" && !r.Id.StartsWith("PSICO-")) || !sentSeekers.Contains(r.IdReferencia)
                        ).ToList();
                    }

                    if (!string.IsNullOrWhiteSpace(consejero))
                    {
                        spResult = spResult.Where(r => 
                            (r.ConsejeroResponsable != null && r.ConsejeroResponsable.Contains(consejero, StringComparison.OrdinalIgnoreCase))
                        ).ToList();
                    }
                    return Ok(spResult.Take(limit));
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notificaciones] sp_ObtenerNotificacionesSistema nuevo no disponible: {ex.Message}");
                // Fallback a versión anterior del SP si existe
                try
                {
                    using var conn = new SqlConnection(_connectionString);
                    var spResultOld = (await conn.QueryAsync<AlertaSistemaDto>(
                        "EXEC dbo.sp_ObtenerNotificacionesSistema @CveUser, @TipoFiltro, @Top",
                        new { CveUser = targetCveUser, TipoFiltro = string.IsNullOrWhiteSpace(tipo) ? "ALL" : tipo.ToUpper(), Top = limit }
                    )).ToList();

                    if (spResultOld != null && spResultOld.Count > 0)
                    {
                        var sentSeekers = await ObtenerSeekerIdsGuiaEnviadaAsync(conn);
                        if (sentSeekers.Count > 0)
                        {
                            spResultOld = spResultOld.Where(r => 
                                (r.Tipo != "PSICOMETRIA_ASIGNADA" && !r.Id.StartsWith("PSICO-")) || !sentSeekers.Contains(r.IdReferencia)
                            ).ToList();
                        }
                        return Ok(spResultOld.Take(limit));
                    }
                }
                catch { }
            }

            // Fallback directo optimizado con EF Core respetando fechas y consejero:
            
            // 1. Citas Vencidas
            if (string.IsNullOrEmpty(tipo) || tipo.Equals("ALL", StringComparison.OrdinalIgnoreCase) || tipo.Equals("CITAS_VENCIDAS", StringComparison.OrdinalIgnoreCase))
            {
                var citas = await _context.AtencionesSolicitante
                    .Where(a => a.Fecha.HasValue && a.Fecha.Value.Date < hoy &&
                                a.Fecha.Value.Date >= fInicio && a.Fecha.Value.Date <= fFin &&
                                a.CveEstatusCita == 1 &&
                                (targetCveUser == null || a.CveUser == targetCveUser || (targetUserName != null && a.Consejera == targetUserName)))
                    .OrderByDescending(a => a.Fecha)
                    .Take(limit)
                    .Select(a => new
                    {
                        a.CveAtencion,
                        a.CveSolicitante,
                        Fecha = a.Fecha.Value,
                        a.Hora,
                        a.Consejera
                    })
                    .ToListAsync();

                var seekerIds = citas.Where(c => c.CveSolicitante.HasValue).Select(c => c.CveSolicitante!.Value).Distinct().ToList();
                var seekers = await _context.Solicitantes
                    .Where(s => seekerIds.Contains(s.CveSolicitante))
                    .ToDictionaryAsync(s => s.CveSolicitante);

                foreach (var c in citas)
                {
                    Solicitante? seeker = null;
                    if (c.CveSolicitante.HasValue) seekers.TryGetValue(c.CveSolicitante.Value, out seeker);

                    var nombre = seeker != null ? $"{seeker.Nombre} {seeker.Paterno} {seeker.Materno}".Trim() : "Buscador de Empleo";
                    var dias = (int)(hoy - c.Fecha.Date).TotalDays;

                    listado.Add(new AlertaSistemaDto
                    {
                        Id = $"CITA-{c.CveAtencion}",
                        Tipo = "CITA_VENCIDA",
                        Categoria = "Citas y Agenda",
                        Severidad = dias >= 3 ? "CRITICA" : "ALTA",
                        IdReferencia = c.CveAtencion,
                        IdSecundario = c.CveSolicitante,
                        Titulo = "Cita de atención vencida sin atender",
                        Subtitulo = nombre,
                        Detalle = $"La cita programada para el {c.Fecha:dd/MM/yyyy} a las {c.Hora ?? "S/H"} no fue atendida el día correspondiente.",
                        PersonaNombre = nombre,
                        PersonaCurp = seeker?.Curp,
                        PersonaEmail = seeker?.Email,
                        PersonaTelefono = seeker?.Telefono,
                        FechaEvento = c.Fecha,
                        DiasTranscurridos = dias,
                        ConsejeroResponsable = c.Consejera ?? "Consejero SIVILAB",
                        AccionSugerida = "ATENDER_CITA"
                    });
                }
            }

            // 2. Postulaciones Sin Seguimiento
            if (string.IsNullOrEmpty(tipo) || tipo.Equals("ALL", StringComparison.OrdinalIgnoreCase) || tipo.Equals("POSTULACIONES_SIN_SEG", StringComparison.OrdinalIgnoreCase))
            {
                var limite = hoy.AddDays(-5);
                var envios = await _context.EnvioSeguimientos
                    .Where(e => e.FechaEnvio.HasValue && e.FechaEnvio.Value.Date >= fInicio && e.FechaEnvio.Value.Date <= fFin &&
                                e.FechaEnvio <= limite &&
                                e.FechaCol == null && e.FechaRechazo == null && e.FechaCancelado == null &&
                                (e.Colocado == null || e.Colocado == "" || e.Colocado == "0") &&
                                (e.Rechazado == null || e.Rechazado == "" || e.Rechazado == "0") &&
                                (e.Cancelado == null || e.Cancelado == "" || e.Cancelado == "0") &&
                                (targetCveUser == null || e.CveConsejeroEnvio == targetCveUser.ToString() || (targetUserName != null && e.CveConsejeroEnvio == targetUserName)))
                    .OrderByDescending(e => e.FechaEnvio)
                    .Take(limit)
                    .Select(e => new
                    {
                        e.CveEnvio,
                        e.CveSolicitante,
                        e.CveVacante,
                        e.FechaEnvio,
                        e.CveConsejeroEnvio
                    })
                    .ToListAsync();

                var eSeekerIds = envios.Where(e => e.CveSolicitante.HasValue).Select(e => e.CveSolicitante!.Value).Distinct().ToList();
                var eSeekers = await _context.Solicitantes.Where(s => eSeekerIds.Contains(s.CveSolicitante)).ToDictionaryAsync(s => s.CveSolicitante);

                var eVacancyIds = envios.Where(e => e.CveVacante.HasValue).Select(e => e.CveVacante!.Value).Distinct().ToList();
                var eVacancies = await _context.Vacantes.Where(v => eVacancyIds.Contains(v.CveVacante)).ToDictionaryAsync(v => v.CveVacante);

                var eCompanyIds = eVacancies.Values.Where(v => v.CveEmpresa.HasValue).Select(v => v.CveEmpresa!.Value).Distinct().ToList();
                var eCompanies = await _context.Empresas.Where(em => eCompanyIds.Contains(em.CveEmpresa)).ToDictionaryAsync(em => em.CveEmpresa);

                foreach (var e in envios)
                {
                    Solicitante? seeker = null;
                    if (e.CveSolicitante.HasValue) eSeekers.TryGetValue(e.CveSolicitante.Value, out seeker);

                    Vacante? vac = null;
                    if (e.CveVacante.HasValue) eVacancies.TryGetValue(e.CveVacante.Value, out vac);

                    string empresaNombre = "Empresa no especificada";
                    if (vac?.CveEmpresa != null && eCompanies.TryGetValue(vac.CveEmpresa.Value, out var emp))
                    {
                        empresaNombre = emp.Nombre ?? empresaNombre;
                    }

                    var nombre = seeker != null ? $"{seeker.Nombre} {seeker.Paterno} {seeker.Materno}".Trim() : "Buscador de Empleo";
                    var dias = e.FechaEnvio.HasValue ? (int)(hoy - e.FechaEnvio.Value.Date).TotalDays : 6;

                    listado.Add(new AlertaSistemaDto
                    {
                        Id = $"ENVIO-{e.CveEnvio}",
                        Tipo = "POSTULACION_SIN_SEGUIMIENTO",
                        Categoria = "Seguimiento a Candidatos",
                        Severidad = dias >= 10 ? "CRITICA" : "ALTA",
                        IdReferencia = e.CveEnvio,
                        IdSecundario = e.CveSolicitante,
                        CveVacante = e.CveVacante,
                        Titulo = "Canalización sin estatus ni seguimiento registrado",
                        Subtitulo = $"{nombre} — {vac?.PuestoOfrecido ?? "Vacante"}",
                        Detalle = $"Candidato canalizado a {empresaNombre} hace {dias} días sin registrar resultado.",
                        PersonaNombre = nombre,
                        PersonaCurp = seeker?.Curp,
                        PersonaEmail = seeker?.Email,
                        PersonaTelefono = seeker?.Telefono,
                        EmpresaNombre = empresaNombre,
                        Puesto = vac?.PuestoOfrecido,
                        FechaEvento = e.FechaEnvio,
                        DiasTranscurridos = dias,
                        ConsejeroResponsable = e.CveConsejeroEnvio ?? "Consejero SIVILAB",
                        AccionSugerida = "DAR_SEGUIMIENTO"
                    });
                }
            }

            // 3. Ofertas Capturadas Sin Postulaciones
            if (string.IsNullOrEmpty(tipo) || tipo.Equals("ALL", StringComparison.OrdinalIgnoreCase) || tipo.Equals("OFERTAS_SIN_POST", StringComparison.OrdinalIgnoreCase))
            {
                var vacantes = await _context.Vacantes
                    .Where(v => v.Estatus == 1 && v.Vigencia >= hoy &&
                                v.Vigencia.Value.Date >= fInicio && v.Vigencia.Value.Date <= fFin &&
                                !_context.EnvioSeguimientos.Any(e => e.CveVacante == v.CveVacante))
                    .OrderByDescending(v => v.CveVacante)
                    .Take(limit)
                    .Select(v => new
                    {
                        v.CveVacante,
                        v.PuestoOfrecido,
                        v.CveEmpresa,
                        v.Salario,
                        v.NoPlazas,
                        v.Vigencia,
                        v.Entrevistador
                    })
                    .ToListAsync();

                var vCompanyIds = vacantes.Where(v => v.CveEmpresa.HasValue).Select(v => v.CveEmpresa!.Value).Distinct().ToList();
                var vCompanies = await _context.Empresas.Where(em => vCompanyIds.Contains(em.CveEmpresa)).ToDictionaryAsync(em => em.CveEmpresa);

                foreach (var v in vacantes)
                {
                    string empresaNombre = "Empresa Empleadora";
                    if (v.CveEmpresa != null && vCompanies.TryGetValue(v.CveEmpresa.Value, out var emp))
                    {
                        empresaNombre = emp.Nombre ?? empresaNombre;
                    }

                    var diasVigencia = v.Vigencia.HasValue ? (int)(v.Vigencia.Value.Date - hoy).TotalDays : 0;

                    listado.Add(new AlertaSistemaDto
                    {
                        Id = $"VACANTE-{v.CveVacante}",
                        Tipo = "OFERTA_SIN_POSTULANTES",
                        Categoria = "Ofertas de Empleo",
                        Severidad = "MEDIA",
                        IdReferencia = v.CveVacante,
                        IdSecundario = v.CveEmpresa,
                        Titulo = "Vacante activa sin candidatos postulados",
                        Subtitulo = $"{v.PuestoOfrecido ?? "Vacante"} — {empresaNombre}",
                        Detalle = $"Oferta disponible con {v.NoPlazas ?? 1} plazas libres sin postulaciones registradas. Vigencia hasta el {v.Vigencia:dd/MM/yyyy}.",
                        EmpresaNombre = empresaNombre,
                        Puesto = v.PuestoOfrecido,
                        FechaEvento = v.Vigencia,
                        DiasTranscurridos = diasVigencia,
                        ConsejeroResponsable = v.Entrevistador ?? "Consejero SIVILAB",
                        AccionSugerida = "BUSCAR_CANDIDATOS"
                    });
                }
            }

            // 4. Baterías Psicométricas Asignadas
            if (string.IsNullOrEmpty(tipo) || tipo.Equals("ALL", StringComparison.OrdinalIgnoreCase) || tipo.Equals("PSICOMETRIA", StringComparison.OrdinalIgnoreCase))
            {
                try
                {
                    using var conn = new SqlConnection(_connectionString);
                    var pruebas = (await conn.QueryAsync<dynamic>(
                        @"SELECT TOP (@limit) Id, CveSolicitante, TipoPrueba, FechaRegistro, EvaluadorUser, RangoResultado 
                          FROM BuscadorPsicometria 
                          WHERE CAST(FechaRegistro AS DATE) >= @fInicio AND CAST(FechaRegistro AS DATE) <= @fFin
                            AND (@targetUser IS NULL OR EvaluadorUser = @targetUser)
                            AND (PuntajesJson IS NULL OR PuntajesJson NOT LIKE '%correoGuiaEnviado%true%')
                            AND NOT EXISTS (
                                SELECT 1 FROM NotificacionConsejero nc 
                                WHERE nc.Enlace LIKE 'GUIA_PSICO_ENVIADA_%' AND nc.CveUser = BuscadorPsicometria.CveSolicitante
                            )
                          ORDER BY Id DESC",
                        new { limit, fInicio, fFin, targetUser = targetUserName }
                    )).ToList();

                    var pSeekerIds = pruebas.Select(p => (int)p.CveSolicitante).Distinct().ToList();
                    var pSeekers = await _context.Solicitantes.Where(s => pSeekerIds.Contains(s.CveSolicitante)).ToDictionaryAsync(s => s.CveSolicitante);

                    foreach (var p in pruebas)
                    {
                        int cveSol = (int)p.CveSolicitante;
                        pSeekers.TryGetValue(cveSol, out var seeker);
                        var nombre = seeker != null ? $"{seeker.Nombre} {seeker.Paterno} {seeker.Materno}".Trim() : "Buscador de Empleo";
                        DateTime? fechaReg = p.FechaRegistro != null ? (DateTime)p.FechaRegistro : null;
                        var dias = fechaReg.HasValue ? (int)(hoy - fechaReg.Value.Date).TotalDays : 0;
                        string tipoPruebaStr = p.TipoPrueba != null ? (string)p.TipoPrueba : "Evaluación";

                        listado.Add(new AlertaSistemaDto
                        {
                            Id = $"PSICO-{p.Id}",
                            Tipo = "PSICOMETRIA_ASIGNADA",
                            Categoria = "Pruebas Psicométricas",
                            Severidad = "INFO",
                            IdReferencia = cveSol,
                            IdSecundario = (int)p.Id,
                            Titulo = $"Evaluación psicométrica ({tipoPruebaStr}) registrada",
                            Subtitulo = $"{nombre} — {tipoPruebaStr}",
                            Detalle = $"El candidato cuenta con prueba psicométrica en el sistema. Puede notificarle la guía de aplicación y credenciales de acceso por correo.",
                            PersonaNombre = nombre,
                            PersonaCurp = seeker?.Curp,
                            PersonaEmail = seeker?.Email,
                            PersonaTelefono = seeker?.Telefono,
                            Puesto = tipoPruebaStr,
                            FechaEvento = fechaReg,
                            DiasTranscurridos = dias,
                            ConsejeroResponsable = p.EvaluadorUser != null ? (string)p.EvaluadorUser : "Consejero SIVILAB",
                            AccionSugerida = "ENVIAR_GUIA_CORREO"
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[Notificaciones] Error consultando psicometría: {ex.Message}");
                }
            }

            if (!string.IsNullOrWhiteSpace(consejero))
            {
                listado = listado.Where(r => 
                    r.ConsejeroResponsable != null && r.ConsejeroResponsable.Contains(consejero, StringComparison.OrdinalIgnoreCase)
                ).ToList();
            }

            var ordenado = listado.OrderBy(r => r.Severidad switch
            {
                "CRITICA" => 1,
                "ALTA" => 2,
                "MEDIA" => 3,
                _ => 4
            }).ThenByDescending(r => r.FechaEvento).ToList();

            return Ok(ordenado.Take(limit));
        }

        [HttpPost("enviar-guia-psicometria")]
        public async Task<IActionResult> EnviarGuiaPsicometria([FromBody] EnviarGuiaPsicometriaRequest request)
        {
            if (request == null || request.SeekerId <= 0)
            {
                return BadRequest(new { error = "Identificador de buscador invalido." });
            }

            var seeker = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == request.SeekerId);
            if (seeker == null)
            {
                return NotFound(new { error = "El candidato no fue encontrado en el sistema." });
            }

            var destinatario = !string.IsNullOrWhiteSpace(request.Email) ? request.Email.Trim() : seeker.Email?.Trim();
            if (string.IsNullOrWhiteSpace(destinatario) || !destinatario.Contains("@"))
            {
                return BadRequest(new { error = "El candidato no cuenta con un correo electronico valido registrado." });
            }

            var candidateName = $"{seeker.Nombre} {seeker.Paterno} {seeker.Materno}".Trim();
            var curp = seeker.Curp ?? "No disponible";
            var tipo = !string.IsNullOrWhiteSpace(request.TipoPrueba) ? request.TipoPrueba.ToUpper() : "BATERIA PSICOMETRICA COMPLETA";

            var portalUrl = "https://empleos.chiapas.gob.mx/sivilab";

            var htmlBody = BuildGuiaPsicometriaHtml(candidateName, curp, destinatario, tipo, portalUrl);

            try
            {
                await _emailService.EnviarCorreoAsync(
                    destinatario,
                    $"Asignación de Batería de Pruebas Psicométricas ({tipo}) - SIVILAB SNE Chiapas",
                    htmlBody
                );

                await RegistrarGuiaEnviadaAsync(request.SeekerId, destinatario, candidateName);

                return Ok(new
                {
                    message = $"Guía de evaluación psicométrica enviada exitosamente a {destinatario}.",
                    destinatario,
                    candidato = candidateName
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = $"Error al enviar correo: {ex.Message}" });
            }
        }

        [HttpPost("marcar-guia-enviada")]
        public async Task<IActionResult> MarcarGuiaEnviada([FromBody] EnviarGuiaPsicometriaRequest request)
        {
            if (request == null || request.SeekerId <= 0)
            {
                return BadRequest(new { error = "Identificador de buscador inválido." });
            }

            var seeker = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == request.SeekerId);
            var candidateName = seeker != null ? $"{seeker.Nombre} {seeker.Paterno} {seeker.Materno}".Trim() : null;
            var email = !string.IsNullOrWhiteSpace(request.Email) ? request.Email.Trim() : seeker?.Email;

            await RegistrarGuiaEnviadaAsync(request.SeekerId, email, candidateName);

            return Ok(new
            {
                message = "Notificación psicométrica retirada exitosamente tras registrarse como enviada.",
                seekerId = request.SeekerId
            });
        }

        private async Task RegistrarGuiaEnviadaAsync(int seekerId, string? email, string? candidateName = null)
        {
            try
            {
                using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var psicoRecords = (await conn.QueryAsync<(int Id, string? PuntajesJson)>(
                    "SELECT Id, PuntajesJson FROM BuscadorPsicometria WHERE CveSolicitante = @SeekerId",
                    new { SeekerId = seekerId }
                )).ToList();

                foreach (var rec in psicoRecords)
                {
                    var dict = new Dictionary<string, object>();
                    if (!string.IsNullOrWhiteSpace(rec.PuntajesJson))
                    {
                        try
                        {
                            dict = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, object>>(rec.PuntajesJson) 
                                   ?? new Dictionary<string, object>();
                        }
                        catch { }
                    }
                    dict["correoGuiaEnviado"] = true;
                    dict["fechaEnvioGuia"] = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss");
                    if (!string.IsNullOrWhiteSpace(email))
                    {
                        dict["correoDestino"] = email.Trim();
                    }

                    string updatedJson = System.Text.Json.JsonSerializer.Serialize(dict);
                    await conn.ExecuteAsync(
                        "UPDATE BuscadorPsicometria SET PuntajesJson = @UpdatedJson WHERE Id = @Id",
                        new { UpdatedJson = updatedJson, Id = rec.Id }
                    );
                }

                // Respaldo en NotificacionConsejero vía SQL directo y EF Core
                var enlace = $"GUIA_PSICO_ENVIADA_{seekerId}";
                var notifExiste = await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(1) FROM NotificacionConsejero WHERE Enlace = @Enlace",
                    new { Enlace = enlace }
                );

                if (notifExiste == 0)
                {
                    await conn.ExecuteAsync(
                        @"INSERT INTO NotificacionConsejero (CveUser, Mensaje, Fecha, Leida, Enlace) 
                          VALUES (@CveUser, @Mensaje, @Fecha, @Leida, @Enlace)",
                        new
                        {
                            CveUser = seekerId,
                            Mensaje = $"Guía psicométrica notificada a {email ?? "candidato"} ({candidateName ?? "Buscador"})",
                            Fecha = DateTime.Now,
                            Leida = true,
                            Enlace = enlace
                        }
                    );
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notificaciones] Error en RegistrarGuiaEnviadaAsync: {ex.Message}");
                throw;
            }
        }

        private async Task<HashSet<int>> ObtenerSeekerIdsGuiaEnviadaAsync(SqlConnection conn)
        {
            try
            {
                var ids = await conn.QueryAsync<int>(
                    @"SELECT DISTINCT p.CveSolicitante 
                      FROM BuscadorPsicometria p
                      WHERE p.PuntajesJson LIKE '%correoGuiaEnviado%true%'
                      UNION
                      SELECT DISTINCT nc.CveUser 
                      FROM NotificacionConsejero nc
                      WHERE nc.Enlace LIKE 'GUIA_PSICO_ENVIADA_%'"
                );
                return ids.ToHashSet();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Notificaciones] Error obteniendo guías enviadas: {ex.Message}");
                return new HashSet<int>();
            }
        }

        private static string BuildGuiaPsicometriaHtml(string candidateName, string curp, string email, string tipoPrueba, string portalUrl)
        {
            return $@"
<!DOCTYPE html>
<html lang=""es"">
<head>
  <meta charset=""UTF-8"">
  <meta http-equiv=""Content-Type"" content=""text/html; charset=UTF-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
  <title>Asignaci&oacute;n de Bater&iacute;a Psicom&eacute;trica - SIVILAB Chiapas</title>
  <style>
    body {{ font-family: 'Segoe UI', Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 20px; color: #1E293B; }}
    .card {{ max-width: 650px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08); border: 1px solid #E2E8F0; }}
    .header {{ background: linear-gradient(135deg, #611232 0%, #4A0E26 100%); padding: 32px 28px; text-align: center; color: #ffffff; }}
    .header-tag {{ display: inline-block; background: rgba(197, 165, 114, 0.25); border: 1px solid #C5A572; color: #F7E8D0; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 12px; border-radius: 9999px; text-transform: uppercase; margin-bottom: 12px; }}
    .header h1 {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .header p {{ margin: 8px 0 0 0; font-size: 13px; color: #F1E5D8; }}
    .body {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 600; color: #0F172A; margin-bottom: 12px; }}
    .lead {{ font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }}
    .credentials {{ background: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 12px; padding: 18px; margin-bottom: 24px; }}
    .cred-row {{ display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; border-bottom: 1px solid #EEF2F6; }}
    .cred-row:last-child {{ border-bottom: none; }}
    .cred-label {{ color: #64748B; font-weight: 600; }}
    .cred-val {{ color: #0F172A; font-weight: 700; font-family: monospace; font-size: 14px; }}
    .steps-box {{ background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 12px; padding: 20px; margin-bottom: 26px; }}
    .steps-title {{ font-size: 14px; font-weight: 700; color: #92400E; margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }}
    .step-item {{ font-size: 13px; color: #78350F; line-height: 1.5; margin-bottom: 8px; padding-left: 8px; }}
    .guide-box {{ background: #F1F5F9; border-left: 4px solid #611232; border-radius: 0 12px 12px 0; padding: 16px 20px; margin-bottom: 28px; }}
    .guide-title {{ font-size: 13px; font-weight: 700; color: #611232; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; }}
    .guide-desc {{ font-size: 12px; color: #475569; line-height: 1.5; }}
    .cta-btn {{ display: block; width: 100%; box-sizing: border-box; text-align: center; background: #611232; color: #ffffff !important; padding: 14px 24px; font-size: 15px; font-weight: 700; text-decoration: none; border-radius: 10px; box-shadow: 0 4px 12px rgba(97, 18, 50, 0.25); }}
    .cta-btn:hover {{ background: #4A0E26; }}
    .footer {{ background: #F1F5F9; border-top: 1px solid #E2E8F0; padding: 20px 28px; text-align: center; font-size: 11px; color: #64748B; line-height: 1.5; }}
  </style>
</head>
<body>
  <div class=""card"">
    <div class=""header"">
      <div class=""header-tag"">Servicio Nacional de Empleo Chiapas</div>
      <h1>Asignaci&oacute;n de Bater&iacute;a de Pruebas Psicom&eacute;tricas</h1>
      <p>Sistema Integral de Vinculaci&oacute;n Laboral (SIVILAB)</p>
    </div>
    <div class=""body"">
      <div class=""greeting"">Estimado(a) {candidateName}:</div>
      <p class=""lead"">
        Le informamos que a trav&eacute;s del Servicio Nacional de Empleo Chiapas y su consejero laboral asignado, se le ha programado la realizaci&oacute;n de su <strong>Bater&iacute;a de Pruebas Psicom&eacute;tricas ({tipoPrueba})</strong>.
      </p>

      <div class=""credentials"">
        <div class=""cred-row"">
          <span class=""cred-label"">Candidato:</span>
          <span class=""cred-val"" style=""font-family: inherit;"">{candidateName}</span>
        </div>
        <div class=""cred-row"">
          <span class=""cred-label"">CURP (Usuario):</span>
          <span class=""cred-val"">{curp}</span>
        </div>
        <div class=""cred-row"">
          <span class=""cred-label"">Correo Registrado:</span>
          <span class=""cred-val"" style=""font-family: inherit;"">{email}</span>
        </div>
        <div class=""cred-row"">
          <span class=""cred-label"">Evaluaci&oacute;n Asignada:</span>
          <span class=""cred-val"" style=""color: #611232; font-family: inherit;"">{tipoPrueba}</span>
        </div>
      </div>

      <div class=""steps-box"">
        <div class=""steps-title"">
          <span style=""font-size: 16px; margin-right: 4px;"">&#128204;</span> Instrucciones y Gu&iacute;a para Responder la Evaluaci&oacute;n:
        </div>
        <div class=""step-item"">1. Ingrese a la plataforma oficial de SIVILAB mediante el bot&oacute;n al final de este correo o desde su navegador.</div>
        <div class=""step-item"">2. Inicie sesi&oacute;n con su usuario institucional o CURP registrada.</div>
        <div class=""step-item"">3. Dir&iacute;jase a la secci&oacute;n <strong>&quot;Mi Perfil&quot; &gt; &quot;Evaluaciones Psicom&eacute;tricas&quot;</strong>.</div>
        <div class=""step-item"">4. Lea cuidadosamente cada uno de los reactivos y responda con total sinceridad en un entorno tranquilo y libre de interrupciones.</div>
        <div class=""step-item"">5. Al concluir, el sistema generar&aacute; autom&aacute;ticamente su constancia y perfil de competencias laborales para canalizaci&oacute;n.</div>
      </div>

      <div class=""guide-box"">
        <div class=""guide-title"">Gu&iacute;a Pr&aacute;ctica Oficial Anexa</div>
        <div class=""guide-desc"">
          Esta prueba mide estilos de trabajo, adaptabilidad en el puesto y competencias clave. Recuerde que <strong>no existen respuestas correctas o incorrectas</strong>, sino que refleja sus talentos y fortalezas para vincularle con el empleo m&aacute;s af&iacute;n. Se estima un tiempo aproximado de 25 a 35 minutos.
        </div>
      </div>

      <a href=""{portalUrl}"" target=""_blank"" class=""cta-btn"">Acceder a SIVILAB y Responder Prueba</a>
    </div>

    <div class=""footer"">
      Gobierno del Estado de Chiapas &bull; Secretar&iacute;a de Econom&iacute;a y del Trabajo &bull; SNE Chiapas<br>
      Este es un mensaje institucional autom&aacute;tico. Por favor, no responda a este correo electr&oacute;nico.
    </div>
  </div>
</body>
</html>";
        }
    }
}