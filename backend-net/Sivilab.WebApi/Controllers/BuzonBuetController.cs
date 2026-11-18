using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Data;
using Microsoft.Data.SqlClient;
using Sivilab.Core.Interfaces;
using Sivilab.Core.DTOs.Buet;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/buzonbuet")]
    [Route("api/buzonbue")]
    public class BuzonBuetController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly IBuetIntegrationService _buetService;

        public BuzonBuetController(SivilabDbContext context, IBuetIntegrationService buetService)
        {
            _context = context;
            _buetService = buetService;
        }

        // ==========================================
        // CONFIGURACIÓN & ESTADO DEL MICROSERVICIO
        // ==========================================
        [HttpGet("config")]
        public async Task<IActionResult> GetConfigInfo()
        {
            var config = await _buetService.ObtenerConfigInfoAsync();
            return Ok(config);
        }

        [HttpPut("config")]
        public async Task<IActionResult> UpdateConfig([FromBody] GuardarBuetConfigRequest request)
        {
            var result = await _buetService.ActualizarConfiguracionAsync(request);
            var updated = await _buetService.ObtenerConfigInfoAsync();
            return Ok(new { success = result, config = updated });
        }

        [HttpGet("probar-conexion")]
        [HttpPost("probar-conexion")]
        public async Task<IActionResult> ProbarConexionMicroservicio()
        {
            var testResult = await _buetService.ProbarConexionMicroservicioAsync();
            return Ok(testResult);
        }

        // ==========================================
        // GENERADOR & GESTOR DE TOKENS DE SEGURIDAD
        // ==========================================
        [HttpGet("tokens")]
        public async Task<IActionResult> GetTokens()
        {
            var tokens = await _buetService.ObtenerTokensAsync();
            return Ok(tokens);
        }

        [HttpPost("tokens/generar")]
        public async Task<IActionResult> GenerarToken([FromBody] GenerarTokenRequest? request)
        {
            var user = User?.Identity?.Name ?? "Administrador";
            var tokenDto = await _buetService.GenerarNuevoTokenAsync(request?.Nombre ?? "", request?.EstablecerComoActivo ?? false, user);
            return Ok(tokenDto);
        }

        [HttpPost("tokens")]
        public async Task<IActionResult> GuardarToken([FromBody] GuardarTokenRequest request)
        {
            var user = User?.Identity?.Name ?? "Administrador";
            var tokenDto = await _buetService.GuardarTokenAsync(request, user);
            return Ok(tokenDto);
        }

        [HttpPut("tokens/{id}/activar")]
        public async Task<IActionResult> ActivarToken(string id)
        {
            var ok = await _buetService.ActivarTokenAsync(id);
            if (!ok) return NotFound(new { message = "Token no encontrado." });
            return Ok(new { success = true, message = "Token activado como principal." });
        }

        [HttpDelete("tokens/{id}")]
        public async Task<IActionResult> EliminarToken(string id)
        {
            var ok = await _buetService.EliminarTokenAsync(id);
            if (!ok) return NotFound(new { message = "Token no encontrado." });
            return Ok(new { success = true, message = "Token eliminado." });
        }

        // ==========================================
        // ESTADO Y CONFIGURACIÓN DEL SERVICIO AUTOMÁTICO
        // ==========================================
        [HttpGet("autosync/status")]
        public async Task<IActionResult> GetAutoSyncStatus()
        {
            var status = await _buetService.ObtenerEstadoAutoSyncAsync();
            return Ok(status);
        }

        public class ConfigAutoSyncRequest
        {
            public bool Habilitado { get; set; } = true;
            public int IntervaloMinutos { get; set; } = 3;
        }

        [HttpPut("autosync/config")]
        public async Task<IActionResult> ConfigurarAutoSync([FromBody] ConfigAutoSyncRequest request)
        {
            await _buetService.ConfigurarAutoSyncAsync(request.Habilitado, request.IntervaloMinutos);
            var updated = await _buetService.ObtenerEstadoAutoSyncAsync();
            return Ok(updated);
        }

        // ==========================================
        // SINCRONIZACIÓN MANUAL / BAJO DEMANDA (PULL & PUSH)
        // ==========================================
        [HttpPost("sincronizar")]
        public async Task<IActionResult> SincronizarDesdeMicroservicio()
        {
            var resultado = await _buetService.EjecutarCicloCompletoSyncAsync();
            return Ok(resultado);
        }

        // ==========================================
        // SALUD DEL MOTOR, RESILIENCIA Y MÉTRICAS
        // ==========================================
        [HttpGet("salud")]
        public async Task<IActionResult> GetSaludMotor()
        {
            var stats = await _buetService.ObtenerEstadisticasSaludAsync();
            return Ok(stats);
        }

        // ==========================================
        // BACKUP AUTOMÁTICO & AUDITORÍA HISTÓRICA
        // ==========================================
        [HttpGet("backups")]
        public async Task<IActionResult> GetBackups([FromQuery] string? tipoEntidad = null, [FromQuery] int top = 50)
        {
            var backups = await _buetService.ObtenerBackupsAsync(tipoEntidad, top);
            return Ok(backups);
        }

        [HttpPost("backups/manual")]
        public async Task<IActionResult> CrearBackupManual([FromBody] CrearBackupManualRequest? request)
        {
            var user = User?.Identity?.Name ?? "Administrador";
            var backup = await _buetService.CrearBackupManualAsync(request?.Motivo ?? "Respaldo Manual Preventivo", user);
            return Ok(new { success = true, backup });
        }

        [HttpPost("backups/{id}/restaurar")]
        public async Task<IActionResult> RestaurarBackup(long id)
        {
            var ok = await _buetService.RestaurarDesdeBackupAsync(id);
            if (!ok) return BadRequest(new { message = "No fue posible restaurar desde el backup seleccionado." });
            return Ok(new { success = true, message = $"Registro #{id} restaurado con éxito a la cola de pendientes." });
        }

        // ==========================================
        // GESTIÓN DE DATOS ATORADOS & REINTENTOS
        // ==========================================
        [HttpGet("atorados")]
        public async Task<IActionResult> GetDatosAtorados()
        {
            var list = await _buetService.ObtenerDatosAtoradosAsync();
            return Ok(list);
        }

        [HttpPost("atorados/reintentar")]
        public async Task<IActionResult> ReintentarTodosAtorados()
        {
            var total = await _buetService.ReintentarTodosAtoradosAsync();
            return Ok(new { success = true, message = $"Se iniciaron {total} reintentos automáticos.", total });
        }

        // ==========================================
        // HISTORIAL DE EVENTOS ENVIADOS A BUET (OUTBOX)
        // ==========================================
        [HttpGet("enviados")]
        public async Task<IActionResult> GetEventosEnviados([FromQuery] int top = 100)
        {
            var enviados = await _buetService.ObtenerEventosEnviadosAsync(top);
            return Ok(enviados);
        }

        [HttpPost("enviados/limpiar")]
        [HttpDelete("enviados")]
        public async Task<IActionResult> LimpiarEventosEnviados()
        {
            var ok = await _buetService.LimpiarEventosEnviadosAsync();
            return Ok(new { success = ok, message = "Historial de eventos enviados de prueba limpiado correctamente." });
        }

        // ==========================================
        // CONSULTAS DE PENDIENTES (STORED PROCEDURES)
        // ==========================================
        [HttpGet("empresas")]
        public async Task<IActionResult> GetEmpresasPendientes()
        {
            var results = new List<BuetPendienteItemDto>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "sp_Bue_Buzon_ListarEmpresas";
                command.CommandType = CommandType.StoredProcedure;
                if (_context.Database.GetDbConnection().State != ConnectionState.Open)
                {
                    await _context.Database.OpenConnectionAsync();
                }
                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        var item = new BuetPendienteItemDto
                        {
                            Id = reader.GetInt32(0),
                            IdBue = reader.GetInt32(1),
                            Referencia = reader.IsDBNull(3) ? (reader.IsDBNull(2) ? "" : reader.GetString(2)) : reader.GetString(3),
                            JsonData = reader.GetString(4),
                            Estatus = reader.GetString(5)
                        };
                        if (reader.FieldCount > 6 && !reader.IsDBNull(6)) item.FechaRecepcion = reader.GetDateTime(6);
                        if (reader.FieldCount > 7 && !reader.IsDBNull(7)) item.Reintentos = reader.GetInt32(7);
                        if (reader.FieldCount > 8 && !reader.IsDBNull(8)) item.MaxReintentos = reader.GetInt32(8);
                        if (reader.FieldCount > 9 && !reader.IsDBNull(9)) item.UltimoError = reader.GetString(9);
                        if (reader.FieldCount > 10 && !reader.IsDBNull(10)) item.ProximoReintento = reader.GetDateTime(10);
                        if (reader.FieldCount > 11 && !reader.IsDBNull(11)) item.HashIntegridad = reader.GetString(11);
                        results.Add(item);
                    }
                }
            }
            return Ok(results);
        }

        [HttpPut("empresas/{id}/estatus")]
        public async Task<IActionResult> UpdateEmpresaEstatus(int id, [FromBody] UpdateBuetEstatusRequest request)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusEmpresa @p0, @p1",
                id, request.Estatus);
            return Ok(new { message = "Estatus actualizado" });
        }

        [HttpGet("vacantes")]
        public async Task<IActionResult> GetVacantesPendientes()
        {
            var results = new List<BuetPendienteItemDto>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "sp_Bue_Buzon_ListarVacantes";
                command.CommandType = CommandType.StoredProcedure;
                if (_context.Database.GetDbConnection().State != ConnectionState.Open)
                {
                    await _context.Database.OpenConnectionAsync();
                }
                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        var item = new BuetPendienteItemDto
                        {
                            Id = reader.GetInt32(0),
                            IdBue = reader.GetInt32(1),
                            Referencia = reader.IsDBNull(2) ? "" : reader.GetString(2),
                            JsonData = reader.GetString(4),
                            Estatus = reader.GetString(5)
                        };
                        if (reader.FieldCount > 6 && !reader.IsDBNull(6)) item.FechaRecepcion = reader.GetDateTime(6);
                        if (reader.FieldCount > 7 && !reader.IsDBNull(7)) item.Reintentos = reader.GetInt32(7);
                        if (reader.FieldCount > 8 && !reader.IsDBNull(8)) item.MaxReintentos = reader.GetInt32(8);
                        if (reader.FieldCount > 9 && !reader.IsDBNull(9)) item.UltimoError = reader.GetString(9);
                        if (reader.FieldCount > 10 && !reader.IsDBNull(10)) item.ProximoReintento = reader.GetDateTime(10);
                        if (reader.FieldCount > 11 && !reader.IsDBNull(11)) item.HashIntegridad = reader.GetString(11);
                        results.Add(item);
                    }
                }
            }
            return Ok(results);
        }

        [HttpPut("vacantes/{id}/estatus")]
        public async Task<IActionResult> UpdateVacanteEstatus(int id, [FromBody] UpdateBuetEstatusRequest request)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusVacante @p0, @p1",
                id, request.Estatus);
            return Ok(new { message = "Estatus actualizado" });
        }

        [HttpGet("solicitantes")]
        public async Task<IActionResult> GetSolicitantesPendientes()
        {
            var results = new List<BuetPendienteItemDto>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "sp_Bue_Buzon_ListarSolicitantes";
                command.CommandType = CommandType.StoredProcedure;
                if (_context.Database.GetDbConnection().State != ConnectionState.Open)
                {
                    await _context.Database.OpenConnectionAsync();
                }
                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        var item = new BuetPendienteItemDto
                        {
                            Id = reader.GetInt32(0),
                            IdBue = reader.GetInt32(1),
                            Referencia = reader.IsDBNull(3) ? (reader.IsDBNull(2) ? "" : reader.GetString(2)) : reader.GetString(3),
                            JsonData = reader.GetString(4),
                            Estatus = reader.GetString(5)
                        };
                        if (reader.FieldCount > 6 && !reader.IsDBNull(6)) item.FechaRecepcion = reader.GetDateTime(6);
                        if (reader.FieldCount > 7 && !reader.IsDBNull(7)) item.Reintentos = reader.GetInt32(7);
                        if (reader.FieldCount > 8 && !reader.IsDBNull(8)) item.MaxReintentos = reader.GetInt32(8);
                        if (reader.FieldCount > 9 && !reader.IsDBNull(9)) item.UltimoError = reader.GetString(9);
                        if (reader.FieldCount > 10 && !reader.IsDBNull(10)) item.ProximoReintento = reader.GetDateTime(10);
                        if (reader.FieldCount > 11 && !reader.IsDBNull(11)) item.HashIntegridad = reader.GetString(11);
                        results.Add(item);
                    }
                }
            }
            return Ok(results);
        }

        [HttpPut("solicitantes/{id}/estatus")]
        public async Task<IActionResult> UpdateSolicitanteEstatus(int id, [FromBody] UpdateBuetEstatusRequest request)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusSolicitante @p0, @p1",
                id, request.Estatus);
            return Ok(new { message = "Estatus actualizado" });
        }


        // ==========================================
        // WEBHOOKS MÁQUINA A MÁQUINA (PUSH)
        // Protegidos por Token Servicio a Servicio
        // ==========================================
        private bool ValidarTokenServicio()
        {
            var authHeader = Request.Headers["Authorization"].ToString();
            var serviceHeader = Request.Headers["X-Service-Token"].ToString();

            return _buetService.ValidarServiceToken(authHeader) ||
                   _buetService.ValidarServiceToken(serviceHeader);
        }

        [HttpPost("webhook/empresa")]
        public async Task<IActionResult> WebhookRecibirEmpresa([FromBody] BuetEmpresaItemDto dto)
        {
            if (!ValidarTokenServicio())
            {
                return Unauthorized(new { message = "Token de seguridad Servicio a Servicio no válido o ausente." });
            }

            var rawJson = dto.RawJson;
            if (string.IsNullOrWhiteSpace(rawJson) && dto.Payload.HasValue)
            {
                try { rawJson = dto.Payload.Value.GetRawText(); }
                catch { rawJson = System.Text.Json.JsonSerializer.Serialize(dto); }
            }
            if (string.IsNullOrWhiteSpace(rawJson)) rawJson = System.Text.Json.JsonSerializer.Serialize(dto);

            var idBuzon = await _buetService.RecibirEmpresaDirectaAsync(dto.IdBue, dto.RFC, dto.RazonSocial, rawJson);

            return Ok(new { message = "Empresa recibida correctamente en Buzón BUET", idBuzon });
        }

        [HttpPost("webhook/vacante")]
        public async Task<IActionResult> WebhookRecibirVacante([FromBody] BuetVacanteItemDto dto)
        {
            if (!ValidarTokenServicio())
            {
                return Unauthorized(new { message = "Token de seguridad Servicio a Servicio no válido o ausente." });
            }

            var rawJson = dto.RawJson;
            if (string.IsNullOrWhiteSpace(rawJson) && dto.Payload.HasValue)
            {
                try { rawJson = dto.Payload.Value.GetRawText(); }
                catch { rawJson = System.Text.Json.JsonSerializer.Serialize(dto); }
            }
            if (string.IsNullOrWhiteSpace(rawJson)) rawJson = System.Text.Json.JsonSerializer.Serialize(dto);

            var idBuzon = await _buetService.RecibirVacanteDirectaAsync(dto.IdBue, dto.Titulo, dto.IdEmpresaSivilab, rawJson);

            return Ok(new { message = "Vacante recibida correctamente en Buzón BUET", idBuzon });
        }

        [HttpPost("webhook/solicitante")]
        public async Task<IActionResult> WebhookRecibirSolicitante([FromBody] BuetSolicitanteItemDto dto)
        {
            if (!ValidarTokenServicio())
            {
                return Unauthorized(new { message = "Token de seguridad Servicio a Servicio no válido o ausente." });
            }

            var rawJson = dto.RawJson;
            if (string.IsNullOrWhiteSpace(rawJson) && dto.Payload.HasValue)
            {
                try { rawJson = dto.Payload.Value.GetRawText(); }
                catch { rawJson = System.Text.Json.JsonSerializer.Serialize(dto); }
            }
            if (string.IsNullOrWhiteSpace(rawJson)) rawJson = System.Text.Json.JsonSerializer.Serialize(dto);

            var idBuzon = await _buetService.RecibirSolicitanteDirectaAsync(dto.IdBue, dto.CURP, dto.NombreCompleto, rawJson);

            return Ok(new { message = "Solicitante recibido correctamente en Buzón BUET", idBuzon });
        }

        // ==========================================
        // WEBHOOK UNIFICADO PARA EVENTOS BUET
        // ==========================================
        [HttpGet("webhook/ping")]
        [HttpPost("webhook/ping")]
        public IActionResult WebhookPing()
        {
            return Ok(new
            {
                status = "OK",
                service = "SIVILAB BUET Interoperability Inbound API",
                timestamp = DateTime.Now,
                version = "2.0",
                message = "SIVILAB listo para recibir notificaciones y eventos desde el Microservicio BUET."
            });
        }

        public class BuetEventoItemDto
        {
            public string? Tipo { get; set; } = "EMPRESA"; // EMPRESA, VACANTE, SOLICITANTE
            public string? TipoEntidad { get; set; } // Soporte contrato Outbox microservicio
            public string? TipoEvento { get; set; } // EMPRESA_VALIDACION_SOLICITADA, etc.
            public string? CorrelationId { get; set; }
            public string? EntidadIdOrigen { get; set; }
            public int IdBue { get; set; }
            public string? Accion { get; set; } // CREAR, ACTUALIZAR, VALIDAR, SINCRONIZAR
            public string? Referencia { get; set; } // RFC o CURP
            public string? Titulo { get; set; } // Razón Social o Puesto
            public int? IdEmpresaSivilab { get; set; }
            public System.Text.Json.JsonElement? Payload { get; set; }
            public string? RawJson { get; set; }
        }

        [HttpPost("webhook/evento")]
        [HttpPost("webhook/eventos")]
        public async Task<IActionResult> WebhookRecibirEvento([FromBody] BuetEventoItemDto evento)
        {
            if (!ValidarTokenServicio())
            {
                return Unauthorized(new { message = "Token de seguridad Servicio a Servicio no válido o ausente." });
            }

            var rawJson = evento.RawJson;
            if (string.IsNullOrWhiteSpace(rawJson) && evento.Payload.HasValue)
            {
                try { rawJson = evento.Payload.Value.GetRawText(); }
                catch { rawJson = System.Text.Json.JsonSerializer.Serialize(evento); }
            }
            if (string.IsNullOrWhiteSpace(rawJson)) rawJson = System.Text.Json.JsonSerializer.Serialize(evento);

            // Determinar Tipo de Entidad con compatibilidad para contrato Outbox
            var tipoClean = (evento.TipoEntidad ?? evento.Tipo ?? "").Trim().ToUpper();
            if (string.IsNullOrEmpty(tipoClean) && !string.IsNullOrEmpty(evento.TipoEvento))
            {
                var te = evento.TipoEvento.ToUpper();
                if (te.Contains("EMPRESA")) tipoClean = "EMPRESA";
                else if (te.Contains("VACANTE") || te.Contains("OFERTA")) tipoClean = "VACANTE";
                else if (te.Contains("SOLICITANTE") || te.Contains("CANDIDATO")) tipoClean = "SOLICITANTE";
            }

            // Extraer metadatos si vienen dentro del objeto payload del microservicio
            if (evento.Payload.HasValue && evento.Payload.Value.ValueKind == System.Text.Json.JsonValueKind.Object)
            {
                var p = evento.Payload.Value;
                if (string.IsNullOrWhiteSpace(evento.Referencia))
                {
                    if (p.TryGetProperty("rfc", out var rfcProp)) evento.Referencia = rfcProp.GetString();
                    else if (p.TryGetProperty("curp", out var curpProp)) evento.Referencia = curpProp.GetString();
                }
                if (string.IsNullOrWhiteSpace(evento.Titulo))
                {
                    if (p.TryGetProperty("nombre", out var nomProp)) evento.Titulo = nomProp.GetString();
                    else if (p.TryGetProperty("razon_social", out var rzProp)) evento.Titulo = rzProp.GetString();
                    else if (p.TryGetProperty("puesto", out var puProp)) evento.Titulo = puProp.GetString();
                    else if (p.TryGetProperty("titulo", out var tiProp)) evento.Titulo = tiProp.GetString();
                }
                if (evento.IdBue == 0)
                {
                    if (p.TryGetProperty("id", out var idProp))
                    {
                        if (idProp.ValueKind == System.Text.Json.JsonValueKind.Number && idProp.TryGetInt32(out var intId)) evento.IdBue = intId;
                        else if (idProp.ValueKind == System.Text.Json.JsonValueKind.String)
                        {
                            var sId = idProp.GetString() ?? "";
                            evento.IdBue = Math.Abs(sId.GetHashCode());
                        }
                    }
                    else if (!string.IsNullOrWhiteSpace(evento.EntidadIdOrigen))
                    {
                        evento.IdBue = Math.Abs(evento.EntidadIdOrigen.GetHashCode());
                    }
                }
            }

            int idBuzon = 0;

            switch (tipoClean)
            {
                case "EMPRESA":
                case "EMPRESAS":
                    idBuzon = await _buetService.RecibirEmpresaDirectaAsync(
                        evento.IdBue,
                        evento.Referencia,
                        evento.Titulo,
                        rawJson
                    );
                    break;

                case "VACANTE":
                case "VACANTES":
                case "OFERTA":
                case "OFERTAS":
                    idBuzon = await _buetService.RecibirVacanteDirectaAsync(
                        evento.IdBue,
                        evento.Titulo ?? evento.Referencia,
                        evento.IdEmpresaSivilab,
                        rawJson
                    );
                    break;

                case "SOLICITANTE":
                case "SOLICITANTES":
                case "CANDIDATO":
                case "CANDIDATOS":
                    idBuzon = await _buetService.RecibirSolicitanteDirectaAsync(
                        evento.IdBue,
                        evento.Referencia,
                        evento.Titulo,
                        rawJson
                    );
                    break;

                default:
                    return BadRequest(new { message = $"Tipo de entidad '{evento.Tipo}' no reconocido. Tipos válidos: EMPRESA, VACANTE, SOLICITANTE." });
            }

            return Ok(new
            {
                success = true,
                message = $"Evento de {tipoClean} procesado y encolado en Buzón SIVILAB exitosamente.",
                idBuzon,
                idBue = evento.IdBue,
                tipo = tipoClean
            });
        }

        // ==========================================
        // INCORPORACIÓN MANUAL DESDE EL MÓDULO DE VALIDACIÓN
        // ==========================================
        [HttpGet("pendientes-incorporacion")]
        public async Task<IActionResult> GetPendientesIncorporacion()
        {
            var list = await _buetService.ObtenerTodosPendientesAsync();
            return Ok(list);
        }

        public class IncorporarBuzonRequest
        {
            public string Tipo { get; set; } = null!; // EMPRESA, VACANTE, SOLICITANTE
            public int Id { get; set; } // Id en tabla Bue_*_Pendientes
        }

        [HttpPost("incorporar")]
        public async Task<IActionResult> IncorporarItem([FromBody] IncorporarBuzonRequest request)
        {
            var user = User?.Identity?.Name ?? "Consejero SIVILAB";
            try
            {
                object resultado = (request.Tipo ?? "").ToUpper() switch
                {
                    "EMPRESA" => await _buetService.IncorporarEmpresaAsync(request.Id, user),
                    "VACANTE" => await _buetService.IncorporarVacanteAsync(request.Id, user),
                    "SOLICITANTE" => await _buetService.IncorporarSolicitanteAsync(request.Id, user),
                    _ => throw new ArgumentException("Tipo no válido. Debe ser EMPRESA, VACANTE o SOLICITANTE.")
                };

                return Ok(resultado);
            }
            catch (Exception ex)
            {
                return BadRequest(new { success = false, message = ex.Message });
            }
        }

        [HttpPost("descartar")]
        public async Task<IActionResult> DescartarItem([FromBody] IncorporarBuzonRequest request)
        {
            var user = User?.Identity?.Name ?? "Consejero SIVILAB";
            try
            {
                var ok = await _buetService.DescartarRegistroBuzonAsync(request.Tipo, request.Id, user);
                return Ok(new { success = ok, message = "Registro descartado del buzón de sincronización." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { success = false, message = ex.Message });
            }
        }
    }
}
