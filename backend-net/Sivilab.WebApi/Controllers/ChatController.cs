using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ChatController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly string _connectionString;

        public ChatController(SivilabDbContext context, IConfiguration configuration)
        {
            _context = context;
            _connectionString = configuration.GetConnectionString("DefaultConnection") 
                ?? _context.Database.GetConnectionString() 
                ?? "";
        }

        private (int? targetCveUser, string? targetUserName, bool isAdmin) ResolveTargetUser()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var asociadoIdClaim = User.FindFirst("AsociadoId")?.Value;
            var roleClaim = User.FindFirst(ClaimTypes.Role)?.Value ?? User.FindFirst("rol")?.Value ?? User.FindFirst("userType")?.Value;
            var userNameClaim = User.FindFirst(ClaimTypes.Name)?.Value ?? User.FindFirst("userName")?.Value;

            bool isAdmin = roleClaim?.Equals("ADMINISTRADOR", StringComparison.OrdinalIgnoreCase) == true 
                        || roleClaim?.Equals("ADMIN", StringComparison.OrdinalIgnoreCase) == true;

            int? cveUser = null;
            if (!string.IsNullOrEmpty(asociadoIdClaim) && int.TryParse(asociadoIdClaim, out int asocId))
            {
                cveUser = asocId;
            }
            else if (!string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int uid))
            {
                cveUser = uid;
            }

            return (cveUser, userNameClaim, isAdmin);
        }

        [HttpGet("mensajes")]
        public async Task<IActionResult> GetMensajes([FromQuery] int? destinatarioId, [FromQuery] string? canal, [FromQuery] int? top)
        {
            var (cveUser, userName, _) = ResolveTargetUser();
            if (!cveUser.HasValue)
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            int limit = top.HasValue && top.Value > 0 ? top.Value : 150;

            // Intento 1: Stored Procedure dbo.sp_ObtenerMensajesChat
            try
            {
                using var conn = new SqlConnection(_connectionString);
                var mensajesSp = await conn.QueryAsync<dynamic>(
                    "EXEC dbo.sp_ObtenerMensajesChat @CveUser, @DestinatarioId, @Canal, @Top",
                    new { CveUser = cveUser.Value, DestinatarioId = destinatarioId, Canal = canal, Top = limit }
                );

                if (mensajesSp != null && mensajesSp.Any())
                {
                    return Ok(mensajesSp);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ChatController] sp_ObtenerMensajesChat fallback a EF/Query: {ex.Message}");
            }

            // Fallback con Dapper / EF Core
            try
            {
                using var conn = new SqlConnection(_connectionString);
                string sql = @"
                    SELECT TOP (@limit)
                        m.Id,
                        m.RemitenteId,
                        ISNULL(ur.Nombre, ISNULL(ur.user_name, 'Consejero SIVILAB')) AS RemitenteNombre,
                        ur.user_name AS RemitenteUserName,
                        ISNULL(ur.Rol, 'Consejero') AS RemitenteRol,
                        m.RemitenteType,
                        m.DestinatarioId,
                        ISNULL(ud.Nombre, ISNULL(ud.user_name, 'Todos los Consejeros')) AS DestinatarioNombre,
                        ud.user_name AS DestinatarioUserName,
                        m.DestinatarioType,
                        ISNULL(m.Asunto, 'GENERAL') AS Asunto,
                        m.Mensaje,
                        ISNULL(m.Leido, 0) AS Leido,
                        m.FechaRegistro,
                        CASE WHEN m.RemitenteId = @cveUser THEN 1 ELSE 0 END AS EsMio
                    FROM dbo.MensajeInterno m
                    LEFT JOIN dbo.Users ur ON m.RemitenteId = ur.CveUser
                    LEFT JOIN dbo.Users ud ON m.DestinatarioId = ud.CveUser
                    WHERE (
                        (@destinatarioId IS NULL OR @destinatarioId = 0)
                        AND (m.DestinatarioId IS NULL OR m.DestinatarioId = 0)
                        AND (@canal IS NULL OR @canal = 'ALL' OR m.Asunto = @canal)
                    ) OR (
                        @destinatarioId IS NOT NULL AND @destinatarioId > 0
                        AND (
                            (m.RemitenteId = @cveUser AND m.DestinatarioId = @destinatarioId)
                            OR
                            (m.RemitenteId = @destinatarioId AND m.DestinatarioId = @cveUser)
                        )
                    )
                    ORDER BY m.FechaRegistro ASC";

                var list = await conn.QueryAsync<dynamic>(sql, new { cveUser = cveUser.Value, destinatarioId, canal, limit });
                return Ok(list);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al obtener mensajes de chat.", details = ex.Message });
            }
        }

        public class EnviarMensajeDto
        {
            public int? DestinatarioId { get; set; }
            public string? Asunto { get; set; }
            public string Mensaje { get; set; } = null!;
        }

        [HttpPost("mensajes")]
        public async Task<IActionResult> EnviarMensaje([FromBody] EnviarMensajeDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Mensaje))
            {
                return BadRequest(new { error = "El contenido del mensaje es requerido." });
            }

            var (cveUser, userName, _) = ResolveTargetUser();
            if (!cveUser.HasValue)
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            var asunto = string.IsNullOrWhiteSpace(dto.Asunto) ? "GENERAL" : dto.Asunto.Trim();
            var mensajeTexto = dto.Mensaje.Trim();
            int? destId = dto.DestinatarioId > 0 ? dto.DestinatarioId : null;

            // Intento 1: Stored Procedure dbo.sp_EnviarMensajeChat
            try
            {
                using var conn = new SqlConnection(_connectionString);
                var resultSp = await conn.QueryFirstOrDefaultAsync<dynamic>(
                    "EXEC dbo.sp_EnviarMensajeChat @RemitenteId, @RemitenteType, @DestinatarioId, @DestinatarioType, @Asunto, @Mensaje",
                    new {
                        RemitenteId = cveUser.Value,
                        RemitenteType = "INTERNAL",
                        DestinatarioId = destId,
                        DestinatarioType = "INTERNAL",
                        Asunto = asunto,
                        Mensaje = mensajeTexto
                    }
                );

                // Si es mensaje directo, notificar también en NotificacionConsejero
                if (destId.HasValue)
                {
                    try
                    {
                        var senderUser = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == cveUser.Value);
                        var senderName = senderUser?.Nombre ?? userName ?? "Un compañero consejero";
                        var notif = new NotificacionConsejero
                        {
                            CveUser = destId.Value,
                            Mensaje = $"Nuevo mensaje de chat de {senderName}: \"{(mensajeTexto.Length > 60 ? mensajeTexto.Substring(0, 57) + "..." : mensajeTexto)}\"",
                            Fecha = DateTime.Now,
                            Leida = false,
                            Enlace = "/consejero?tab=notificaciones&subtab=chat"
                        };
                        _context.NotificacionesConsejeros.Add(notif);
                        await _context.SaveChangesAsync();
                    }
                    catch (Exception notifEx)
                    {
                        Console.WriteLine($"[ChatController] No se pudo generar notificación secundaria: {notifEx.Message}");
                    }
                }

                if (resultSp != null)
                {
                    return Ok(resultSp);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ChatController] sp_EnviarMensajeChat fallback a EF: {ex.Message}");
            }

            // Fallback directo con EF Core
            try
            {
                var nuevoMensaje = new MensajeInterno
                {
                    RemitenteId = cveUser.Value,
                    RemitenteType = "INTERNAL",
                    DestinatarioId = destId,
                    DestinatarioType = "INTERNAL",
                    Asunto = asunto,
                    Mensaje = mensajeTexto,
                    Leido = false,
                    FechaRegistro = DateTime.Now
                };

                _context.MensajesInternos.Add(nuevoMensaje);
                await _context.SaveChangesAsync();

                // Notificación al destinatario directo
                if (destId.HasValue)
                {
                    try
                    {
                        var senderUser = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == cveUser.Value);
                        var senderName = senderUser?.Nombre ?? userName ?? "Un consejero";
                        var notif = new NotificacionConsejero
                        {
                            CveUser = destId.Value,
                            Mensaje = $"Nuevo mensaje de chat de {senderName}: \"{(mensajeTexto.Length > 60 ? mensajeTexto.Substring(0, 57) + "..." : mensajeTexto)}\"",
                            Fecha = DateTime.Now,
                            Leida = false,
                            Enlace = "/consejero?tab=notificaciones&subtab=chat"
                        };
                        _context.NotificacionesConsejeros.Add(notif);
                        await _context.SaveChangesAsync();
                    }
                    catch { }
                }

                var sender = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == cveUser.Value);

                return Ok(new
                {
                    id = nuevoMensaje.Id,
                    remitenteId = nuevoMensaje.RemitenteId,
                    remitenteNombre = sender?.Nombre ?? sender?.UserName ?? userName ?? "Consejero SIVILAB",
                    remitenteUserName = sender?.UserName ?? userName,
                    remitenteRol = sender?.Rol ?? "Consejero",
                    destinatarioId = nuevoMensaje.DestinatarioId,
                    asunto = nuevoMensaje.Asunto,
                    mensaje = nuevoMensaje.Mensaje,
                    leido = nuevoMensaje.Leido,
                    fechaRegistro = nuevoMensaje.FechaRegistro,
                    esMio = true
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al enviar mensaje de chat.", details = ex.Message });
            }
        }

        [HttpPut("mensajes/{id}/leer")]
        public async Task<IActionResult> MarcarLeido(int id)
        {
            var (cveUser, _, _) = ResolveTargetUser();
            if (!cveUser.HasValue)
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            try
            {
                using var conn = new SqlConnection(_connectionString);
                await conn.ExecuteAsync(
                    "EXEC dbo.sp_MarcarMensajeChatLeido @Id, @DestinatarioId",
                    new { Id = id, DestinatarioId = cveUser.Value }
                );
                return Ok(new { message = "Mensaje marcado como leído." });
            }
            catch
            {
                var msg = await _context.MensajesInternos.FirstOrDefaultAsync(m => m.Id == id && (m.DestinatarioId == cveUser.Value || m.DestinatarioId == null));
                if (msg != null)
                {
                    msg.Leido = true;
                    await _context.SaveChangesAsync();
                }
                return Ok(new { message = "Mensaje marcado como leído." });
            }
        }

        [HttpPut("conversacion/{remitenteId}/leer")]
        public async Task<IActionResult> MarcarConversacionLeida(int remitenteId)
        {
            var (cveUser, _, _) = ResolveTargetUser();
            if (!cveUser.HasValue)
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            try
            {
                using var conn = new SqlConnection(_connectionString);
                await conn.ExecuteAsync(
                    "EXEC dbo.sp_MarcarMensajeChatLeido NULL, @DestinatarioId, @RemitenteId",
                    new { DestinatarioId = cveUser.Value, RemitenteId = remitenteId }
                );
            }
            catch
            {
                var unreadList = await _context.MensajesInternos
                    .Where(m => m.RemitenteId == remitenteId && m.DestinatarioId == cveUser.Value && (m.Leido == null || m.Leido == false))
                    .ToListAsync();

                foreach (var m in unreadList)
                {
                    m.Leido = true;
                }
                await _context.SaveChangesAsync();
            }

            // Marcar también las notificaciones directas asociadas a chat en NotificacionConsejero
            try
            {
                var notifs = await _context.NotificacionesConsejeros
                    .Where(n => n.CveUser == cveUser.Value && !n.Leida && (n.Enlace.Contains("subtab=chat") || n.Mensaje.Contains("mensaje de chat")))
                    .ToListAsync();
                foreach (var n in notifs)
                {
                    n.Leida = true;
                }
                await _context.SaveChangesAsync();
            }
            catch { }

            return Ok(new { message = "Conversación marcada como leída." });
        }

        [HttpGet("consejeros")]
        public async Task<IActionResult> GetConsejerosChat()
        {
            var (cveUser, _, _) = ResolveTargetUser();

            try
            {
                using var conn = new SqlConnection(_connectionString);
                var consejerosSp = await conn.QueryAsync<dynamic>(
                    "EXEC dbo.sp_ObtenerConsejerosChat @CveUser",
                    new { CveUser = cveUser }
                );

                if (consejerosSp != null && consejerosSp.Any())
                {
                    return Ok(consejerosSp);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ChatController] sp_ObtenerConsejerosChat fallback: {ex.Message}");
            }

            // Fallback con EF Core
            try
            {
                var users = await _context.Users
                    .Where(u => u.Activo == 1 && (!cveUser.HasValue || u.CveUser != cveUser.Value))
                    .OrderBy(u => u.Nombre)
                    .Select(u => new
                    {
                        cveUser = u.CveUser,
                        nombre = u.Nombre ?? u.UserName,
                        userName = u.UserName,
                        email = u.Email ?? "",
                        rol = u.Rol ?? "Consejero",
                        cveUnOperativa = u.CveUnOperativa,
                        mensajesNoLeidos = cveUser.HasValue 
                            ? _context.MensajesInternos.Count(m => m.RemitenteId == u.CveUser && m.DestinatarioId == cveUser.Value && (m.Leido == null || m.Leido == false))
                            : 0
                    })
                    .ToListAsync();

                return Ok(users);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al listar consejeros.", details = ex.Message });
            }
        }

        [HttpGet("resumen-no-leidos")]
        public async Task<IActionResult> GetResumenNoLeidos()
        {
            var (cveUser, _, _) = ResolveTargetUser();
            if (!cveUser.HasValue)
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            try
            {
                var totalNoLeidos = await _context.MensajesInternos
                    .Where(m => m.DestinatarioId == cveUser.Value && (m.Leido == null || m.Leido == false))
                    .CountAsync();

                var ultimosMensajes = await _context.MensajesInternos
                    .Where(m => m.DestinatarioId == cveUser.Value && (m.Leido == null || m.Leido == false))
                    .OrderByDescending(m => m.FechaRegistro)
                    .Take(5)
                    .ToListAsync();

                return Ok(new
                {
                    totalNoLeidos,
                    ultimosMensajes
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al calcular mensajes no leídos.", details = ex.Message });
            }
        }
    }
}
