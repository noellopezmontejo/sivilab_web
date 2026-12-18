using Microsoft.AspNetCore.Authorization;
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
    [Authorize]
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

        [HttpGet("resumen-estados")]
        public async Task<IActionResult> GetResumenEstados([FromQuery] int top = 150)
        {
            var errores = new List<object>();
            var reintentos = new List<object>();
            var recibidosExito = new List<object>();

            try
            {
                var connStr = _context.Database.GetConnectionString();
                using var conn = new SqlConnection(connStr);
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_ObtenerResumenEstados";
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.Add(new SqlParameter("@Top", top));

                using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    errores.Add(new
                    {
                        id = reader.GetInt64(0),
                        tipoEntidad = reader.IsDBNull(1) ? "" : reader.GetString(1),
                        idSivilab = reader.IsDBNull(2) ? (int?)null : reader.GetInt32(2),
                        referencia = reader.IsDBNull(3) ? "" : reader.GetString(3),
                        statusCode = reader.IsDBNull(4) ? 0 : reader.GetInt32(4),
                        errorDetalle = reader.IsDBNull(5) ? "" : reader.GetString(5),
                        fecha = reader.IsDBNull(6) ? DateTime.Now : reader.GetDateTime(6),
                        origen = reader.IsDBNull(7) ? "MICROSERVICIO" : reader.GetString(7)
                    });
                }

                if (await reader.NextResultAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        reintentos.Add(new
                        {
                            id = reader.GetInt32(0),
                            tipoEntidad = reader.IsDBNull(1) ? "" : reader.GetString(1),
                            idBue = reader.IsDBNull(2) ? 0 : reader.GetInt32(2),
                            referencia = reader.IsDBNull(3) ? "" : reader.GetString(3),
                            estatus = reader.IsDBNull(4) ? "" : reader.GetString(4),
                            reintentos = reader.IsDBNull(5) ? 0 : reader.GetInt32(5),
                            ultimoError = reader.IsDBNull(6) ? "" : reader.GetString(6),
                            proximoReintento = reader.IsDBNull(7) ? (DateTime?)null : reader.GetDateTime(7),
                            fecha = reader.IsDBNull(8) ? DateTime.Now : reader.GetDateTime(8),
                            jsonData = reader.IsDBNull(9) ? "" : reader.GetString(9)
                        });
                    }
                }

                if (await reader.NextResultAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        recibidosExito.Add(new
                        {
                            id = reader.GetInt32(0),
                            tipoEntidad = reader.IsDBNull(1) ? "" : reader.GetString(1),
                            idBue = reader.IsDBNull(2) ? 0 : reader.GetInt32(2),
                            referencia = reader.IsDBNull(3) ? "" : reader.GetString(3),
                            estatus = reader.IsDBNull(4) ? "Incorporado" : reader.GetString(4),
                            fecha = reader.IsDBNull(5) ? DateTime.Now : reader.GetDateTime(5),
                            jsonData = reader.IsDBNull(6) ? "" : reader.GetString(6)
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                return Ok(new
                {
                    errores,
                    reintentos,
                    recibidosExito,
                    spWarning = ex.Message
                });
            }

            return Ok(new { errores, reintentos, recibidosExito });
        }

        [HttpPost("enviados/limpiar")]
        [HttpDelete("enviados")]
        public async Task<IActionResult> LimpiarEventosEnviados()
        {
            var ok = await _buetService.LimpiarEventosEnviadosAsync();
            return Ok(new { success = ok, message = "Historial de eventos enviados de prueba limpiado correctamente." });
        }

        [HttpDelete("enviados/{id:long}")]
        [HttpPost("enviados/{id:long}/eliminar")]
        public async Task<IActionResult> EliminarEventoEnviado(long id)
        {
            var ok = await _buetService.EliminarEventoEnviadoAsync(id);
            return Ok(new { success = ok, message = ok ? $"Evento #{id} eliminado correctamente." : "No se pudo eliminar el evento." });
        }

        [HttpDelete("backups/{id:long}")]
        [HttpPost("backups/{id:long}/eliminar")]
        public async Task<IActionResult> EliminarBackup(long id)
        {
            var ok = await _buetService.EliminarBackupAsync(id);
            return Ok(new { success = ok, message = ok ? $"Registro de historial #{id} eliminado correctamente." : "No se pudo eliminar el registro." });
        }

        public class EliminarBackupsLoteRequest
        {
            public List<long> Ids { get; set; } = new List<long>();
        }

        [HttpPost("backups/eliminar-lote")]
        public async Task<IActionResult> EliminarBackupsLote([FromBody] EliminarBackupsLoteRequest request)
        {
            var ids = request?.Ids ?? new List<long>();
            if (ids.Count == 0)
            {
                return BadRequest(new { success = false, message = "Debe seleccionar al menos un respaldo para eliminar." });
            }

            var eliminados = await _buetService.EliminarBackupsLoteAsync(ids);
            return Ok(new
            {
                success = true,
                eliminados,
                message = $"{eliminados} registro(s) de historial eliminados correctamente."
            });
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
            var apiKeyHeader = Request.Headers["X-Api-Key"].ToString();
            var internalApiKeyHeader = Request.Headers["X-Internal-Api-Key"].ToString();

            return _buetService.ValidarServiceToken(authHeader) ||
                   _buetService.ValidarServiceToken(serviceHeader) ||
                   _buetService.ValidarServiceToken(apiKeyHeader) ||
                   _buetService.ValidarServiceToken(internalApiKeyHeader);
        }

        [AllowAnonymous]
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

        [AllowAnonymous]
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

        [AllowAnonymous]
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
        [AllowAnonymous]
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

        [AllowAnonymous]
        [HttpPost("webhook")]
        [HttpPost("webhook/validaciones")]
        [HttpPost("validaciones")]
        [HttpPost("webhook/resultado")]
        [HttpPost("validaciones/resultado")]
        [HttpPost("webhook/evento")]
        [HttpPost("webhook/eventos")]
        [HttpPost("webhook/events")]
        public async Task<IActionResult> WebhookRecibirEvento([FromBody] BuetEventoItemDto evento)
        {
            if (!ValidarTokenServicio())
            {
                return Unauthorized(new { message = "Token de seguridad Servicio a Servicio no válido o ausente." });
            }

            // Resolver correlationId desde body o header X-Correlation-Id
            var headerCorr = Request.Headers["X-Correlation-Id"].ToString();
            var correlationId = !string.IsNullOrWhiteSpace(evento.CorrelationId)
                ? evento.CorrelationId.Trim()
                : (!string.IsNullOrWhiteSpace(headerCorr) ? headerCorr.Trim() : Guid.NewGuid().ToString());

            // Determinar Tipo de Entidad con compatibilidad para contrato Outbox
            var tipoClean = (evento.TipoEntidad ?? evento.Tipo ?? "").Trim().ToUpper();
            if (string.IsNullOrEmpty(tipoClean) && !string.IsNullOrEmpty(evento.TipoEvento))
            {
                var te = evento.TipoEvento.ToUpper();
                if (te.Contains("EMPRESA")) tipoClean = "EMPRESA";
                else if (te.Contains("VACANTE") || te.Contains("OFERTA")) tipoClean = "VACANTE";
                else if (te.Contains("SOLICITANTE") || te.Contains("CANDIDATO")) tipoClean = "CANDIDATO";
                else if (te.Contains("POSTULACION")) tipoClean = "POSTULACION";
                else if (te.Contains("ANUNCIO")) tipoClean = "ANUNCIO";
            }

            // Regla transversal #2: Idempotencia por correlationId (no duplicar ni fallar ante reintentos)
            var connStr = _context.Database.GetConnectionString();
            if (!string.IsNullOrWhiteSpace(connStr))
            {
                try
                {
                    using var connIdemp = new SqlConnection(connStr);
                    using var cmdCheck = new SqlCommand("sp_Bue_VerificarIdempotencia", connIdemp)
                    {
                        CommandType = CommandType.StoredProcedure
                    };
                    cmdCheck.Parameters.AddWithValue("@CorrelationId", correlationId);
                    await connIdemp.OpenAsync();
                    using var reader = await cmdCheck.ExecuteReaderAsync();
                    if (await reader.ReadAsync())
                    {
                        return Ok(new SivilabValidacionResponseDto
                        {
                            CorrelationId = correlationId,
                            EstadoValidacion = reader["EstadoValidacion"]?.ToString() ?? BuetEstadosValidacion.PENDIENTE,
                            EntidadIdSivilab = reader["EntidadIdSivilab"]?.ToString(),
                            MotivoRechazo = reader["MotivoRechazo"] == DBNull.Value ? null : reader["MotivoRechazo"]?.ToString()
                        });
                    }
                }
                catch
                {
                    // Si sp_Bue_VerificarIdempotencia aún no existe en BD, continuar sin interrumpir
                }
            }

            var rawJson = evento.RawJson;
            if (string.IsNullOrWhiteSpace(rawJson) && evento.Payload.HasValue)
            {
                try { rawJson = evento.Payload.Value.GetRawText(); }
                catch { rawJson = System.Text.Json.JsonSerializer.Serialize(evento); }
            }
            if (string.IsNullOrWhiteSpace(rawJson)) rawJson = System.Text.Json.JsonSerializer.Serialize(evento);

            // Detectar si es una RESPUESTA / CALLBACK de estatus desde el Microservicio (VALIDACION_RESULTADO o POSTULACION_ESTADO_ACTUALIZADO)
            var tipoEventoUpper = (evento.TipoEvento ?? "").Trim().ToUpperInvariant();
            string? estadoValidacionCb = null;
            string? entidadBuetCb = evento.EntidadIdOrigen;
            string? entidadSivilabCb = null;
            string? motivoRechazoCb = null;

            if (evento.Payload.HasValue && evento.Payload.Value.ValueKind == System.Text.Json.JsonValueKind.Object)
            {
                var pCb = evento.Payload.Value;
                if (pCb.TryGetProperty("estadoValidacion", out var ev1)) estadoValidacionCb = ev1.GetString();
                else if (pCb.TryGetProperty("estado_validacion", out var ev2)) estadoValidacionCb = ev2.GetString();
                else if (tipoEventoUpper == "POSTULACION_ESTADO_ACTUALIZADO" && pCb.TryGetProperty("estatus_postulacion", out var ep1))
                    estadoValidacionCb = ep1.GetString();

                if (pCb.TryGetProperty("entidadIdBuet", out var eb1)) entidadBuetCb = eb1.GetString();
                if (pCb.TryGetProperty("entidadIdSivilab", out var es1)) entidadSivilabCb = es1.GetString();
                if (pCb.TryGetProperty("motivoRechazo", out var mr1) && mr1.ValueKind == System.Text.Json.JsonValueKind.String) motivoRechazoCb = mr1.GetString();
                else if (pCb.TryGetProperty("motivo_rechazo", out var mr2) && mr2.ValueKind == System.Text.Json.JsonValueKind.String) motivoRechazoCb = mr2.GetString();
            }

            bool esCallbackRespuesta =
                tipoEventoUpper == "VALIDACION_RESULTADO" ||
                tipoEventoUpper == "POSTULACION_ESTADO_ACTUALIZADO" ||
                !string.IsNullOrWhiteSpace(estadoValidacionCb);

            if (esCallbackRespuesta)
            {
                var cbResult = await _buetService.ProcesarRespuestaValidacionAsync(
                    correlationId,
                    string.IsNullOrWhiteSpace(tipoClean) ? "EMPRESA" : tipoClean,
                    entidadBuetCb,
                    entidadSivilabCb,
                    estadoValidacionCb ?? BuetEstadosValidacion.APROBADA,
                    motivoRechazoCb,
                    rawJson);

                return Ok(cbResult);
            }

            string? entidadUuid = evento.EntidadIdOrigen;

            // Extraer metadatos si vienen dentro del objeto payload del microservicio
            if (evento.Payload.HasValue && evento.Payload.Value.ValueKind == System.Text.Json.JsonValueKind.Object)
            {
                var p = evento.Payload.Value;
                if (string.IsNullOrWhiteSpace(entidadUuid) && p.TryGetProperty("id", out var idStrProp) && idStrProp.ValueKind == System.Text.Json.JsonValueKind.String)
                {
                    entidadUuid = idStrProp.GetString();
                }
                if (string.IsNullOrWhiteSpace(evento.Referencia))
                {
                    if (p.TryGetProperty("rfc", out var rfcProp)) evento.Referencia = rfcProp.GetString();
                    else if (p.TryGetProperty("curp", out var curpProp)) evento.Referencia = curpProp.GetString();
                    else if (p.TryGetProperty("folio", out var folProp)) evento.Referencia = folProp.GetString();
                }
                if (string.IsNullOrWhiteSpace(evento.Titulo))
                {
                    if (p.TryGetProperty("nombre", out var nomProp)) evento.Titulo = nomProp.GetString();
                    else if (p.TryGetProperty("razon_social", out var rzProp)) evento.Titulo = rzProp.GetString();
                    else if (p.TryGetProperty("puesto_nombre", out var pnProp)) evento.Titulo = pnProp.GetString();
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
            string estadoValidacionFinal = BuetEstadosValidacion.EN_REVISION;
            string? motivoPendienteFinal = null;
            int? cveEnvioAuto = null;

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

                case "POSTULACION":
                case "POSTULACIONES":
                    if (!string.IsNullOrWhiteSpace(connStr))
                    {
                        try
                        {
                            string? vacId = null, candId = null, estPost = "ENVIADO";
                            if (evento.Payload.HasValue && evento.Payload.Value.ValueKind == System.Text.Json.JsonValueKind.Object)
                            {
                                var p = evento.Payload.Value;
                                if (p.TryGetProperty("vacante_id", out var vp)) vacId = vp.GetString();
                                if (p.TryGetProperty("candidato_id", out var cp)) candId = cp.GetString();
                                if (p.TryGetProperty("estatus_postulacion", out var ep)) estPost = ep.GetString() ?? "ENVIADO";
                            }
                            using var connPost = new SqlConnection(connStr);
                            using var cmdPost = new SqlCommand("sp_Bue_RecibirPostulacion", connPost)
                            {
                                CommandType = CommandType.StoredProcedure
                            };
                            cmdPost.Parameters.AddWithValue("@CorrelationId", correlationId);
                            cmdPost.Parameters.AddWithValue("@IdPostulacionBuet", (object?)entidadUuid ?? DBNull.Value);
                            cmdPost.Parameters.AddWithValue("@VacanteIdBuet", (object?)vacId ?? DBNull.Value);
                            cmdPost.Parameters.AddWithValue("@CandidatoIdBuet", (object?)candId ?? DBNull.Value);
                            cmdPost.Parameters.AddWithValue("@EstatusPostulacion", estPost);
                            cmdPost.Parameters.AddWithValue("@RawJson", rawJson);
                            await connPost.OpenAsync();
                            var scalar = await cmdPost.ExecuteScalarAsync();
                            if (scalar != null && int.TryParse(scalar.ToString(), out var parsedId)) idBuzon = parsedId;

                            var (incOk, cveEnv, motivoInc) = await _buetService.IntentarIncorporarPostulacionAutomaticaAsync(
                                idBuzon,
                                entidadUuid,
                                vacId,
                                candId,
                                "BUET_AUTO");
                            if (incOk)
                            {
                                estadoValidacionFinal = BuetEstadosValidacion.APROBADA;
                                cveEnvioAuto = cveEnv;
                            }
                            else
                            {
                                estadoValidacionFinal = BuetEstadosValidacion.PENDIENTE;
                                motivoPendienteFinal = motivoInc;
                            }
                        }
                        catch
                        {
                            // Si sp_Bue_RecibirPostulacion aún no existe, registrar éxito idempotente
                        }
                    }
                    break;

                case "ANUNCIO":
                    // Recepción de anuncio / consulta BUET
                    idBuzon = 1;
                    break;

                default:
                    return BadRequest(new { message = $"Tipo de entidad '{tipoClean}' no reconocido. Tipos válidos: EMPRESA, VACANTE, CANDIDATO, POSTULACION." });
            }

            var entidadIdSivilab = cveEnvioAuto.HasValue
                ? $"SIV-POS-{cveEnvioAuto.Value}"
                : (!string.IsNullOrWhiteSpace(entidadUuid)
                    ? entidadUuid
                    : $"SIV-{tipoClean[..Math.Min(3, tipoClean.Length)]}-{idBuzon}");

            // Persistir registro de idempotencia
            if (!string.IsNullOrWhiteSpace(connStr))
            {
                try
                {
                    using var connSave = new SqlConnection(connStr);
                    using var cmdSave = new SqlCommand("sp_Bue_GuardarIdempotencia", connSave)
                    {
                        CommandType = CommandType.StoredProcedure
                    };
                    cmdSave.Parameters.AddWithValue("@CorrelationId", correlationId);
                    cmdSave.Parameters.AddWithValue("@TipoEvento", evento.TipoEvento ?? $"{tipoClean}_VALIDACION_SOLICITADA");
                    cmdSave.Parameters.AddWithValue("@TipoEntidad", tipoClean);
                    cmdSave.Parameters.AddWithValue("@EntidadIdOrigen", (object?)entidadUuid ?? DBNull.Value);
                    cmdSave.Parameters.AddWithValue("@EstadoValidacion", estadoValidacionFinal);
                    cmdSave.Parameters.AddWithValue("@EntidadIdSivilab", entidadIdSivilab);
                    cmdSave.Parameters.AddWithValue("@MotivoRechazo", (object?)motivoPendienteFinal ?? DBNull.Value);
                    cmdSave.Parameters.AddWithValue("@IdBuzon", idBuzon);
                    await connSave.OpenAsync();
                    await cmdSave.ExecuteNonQueryAsync();
                }
                catch
                {
                    // Continuar si el SP de idempotencia aún está pendiente en BD
                }
            }

            // Notificar a los operadores correspondientes a la Unidad Operativa / ubicación del registro recibido
            try
            {
                string? codigoPostal = null;
                int? cveMunicipio = null;
                if (evento.Payload.HasValue && evento.Payload.Value.ValueKind == System.Text.Json.JsonValueKind.Object)
                {
                    var p = evento.Payload.Value;
                    if (p.TryGetProperty("codigo_postal", out var cp1) && cp1.ValueKind == System.Text.Json.JsonValueKind.String) codigoPostal = cp1.GetString();
                    else if (p.TryGetProperty("codigoPostal", out var cp2) && cp2.ValueKind == System.Text.Json.JsonValueKind.String) codigoPostal = cp2.GetString();
                    else if (p.TryGetProperty("cp", out var cp3) && cp3.ValueKind == System.Text.Json.JsonValueKind.String) codigoPostal = cp3.GetString();

                    if (p.TryGetProperty("municipio_id", out var m1) && m1.TryGetInt32(out var mi1)) cveMunicipio = mi1;
                    else if (p.TryGetProperty("cveMunicipios", out var m2) && m2.TryGetInt32(out var mi2)) cveMunicipio = mi2;
                }

                var tituloNotif = cveEnvioAuto.HasValue
                    ? $"{evento.Titulo ?? "Postulación"} (Incorporada automáticamente #{cveEnvioAuto.Value})"
                    : (!string.IsNullOrWhiteSpace(motivoPendienteFinal)
                        ? $"{evento.Titulo ?? "Postulación"} (Pendiente: {motivoPendienteFinal})"
                        : evento.Titulo);

                await _buetService.NotificarOperadoresPorUbicacionAsync(
                    tipoClean,
                    evento.Referencia ?? entidadUuid ?? $"#{idBuzon}",
                    tituloNotif,
                    codigoPostal,
                    cveMunicipio);
            }
            catch { }

            // Respuesta obligatoria pactada en Manual de Integración (Sección 5.1)
            return Ok(new SivilabValidacionResponseDto
            {
                CorrelationId = correlationId,
                EstadoValidacion = estadoValidacionFinal,
                EntidadIdSivilab = entidadIdSivilab,
                MotivoRechazo = motivoPendienteFinal
            });
        }

        // ==========================================
        // INCORPORACIÓN MANUAL DESDE EL MÓDULO DE VALIDACIÓN
        // ==========================================
        [HttpGet("pendientes-incorporacion")]
        public async Task<IActionResult> GetPendientesIncorporacion([FromQuery] bool todos = false)
        {
            var list = await _buetService.ObtenerTodosPendientesAsync(todos);
            return Ok(list);
        }

        public class IncorporarBuzonRequest
        {
            public string Tipo { get; set; } = null!; // EMPRESA, VACANTE, SOLICITANTE, POSTULACION
            public int Id { get; set; } // Id en tabla Bue_*_Pendientes o BuzonBuetPostulaciones
            public string? EstadoValidacion { get; set; } // PENDIENTE, EN_REVISION, INFO_REQUERIDA, APROBADA, RECHAZADA, VETADA
            public string? MotivoRechazo { get; set; }
        }

        [HttpPost("incorporar")]
        public async Task<IActionResult> IncorporarItem([FromBody] IncorporarBuzonRequest request)
        {
            var user = User?.Identity?.Name ?? "Consejero SIVILAB";
            try
            {
                var estado = string.IsNullOrWhiteSpace(request.EstadoValidacion)
                    ? Sivilab.Core.DTOs.Buet.BuetEstadosValidacion.APROBADA
                    : request.EstadoValidacion.Trim().ToUpperInvariant();

                object resultado;
                if (estado == Sivilab.Core.DTOs.Buet.BuetEstadosValidacion.APROBADA)
                {
                    resultado = (request.Tipo ?? "").ToUpper() switch
                    {
                        "EMPRESA" => await _buetService.IncorporarEmpresaAsync(request.Id, user),
                        "VACANTE" => await _buetService.IncorporarVacanteAsync(request.Id, user),
                        "SOLICITANTE" or "CANDIDATO" => await _buetService.IncorporarSolicitanteAsync(request.Id, user),
                        "POSTULACION" => await _buetService.IncorporarPostulacionAsync(request.Id, user),
                        _ => throw new ArgumentException("Tipo no válido. Debe ser EMPRESA, VACANTE, SOLICITANTE o POSTULACION.")
                    };
                }
                else
                {
                    if (estado == Sivilab.Core.DTOs.Buet.BuetEstadosValidacion.RECHAZADA || estado == Sivilab.Core.DTOs.Buet.BuetEstadosValidacion.VETADA)
                    {
                        await _buetService.DescartarRegistroBuzonAsync(request.Tipo ?? "", request.Id, user);
                    }
                    resultado = new { success = true, idBuzon = request.Id, mensaje = $"Dictamen '{estado}' aplicado al registro #{request.Id}." };
                }

                string? entidadSivilabId = null;
                try
                {
                    var json = System.Text.Json.JsonSerializer.Serialize(resultado);
                    using var doc = System.Text.Json.JsonDocument.Parse(json);
                    if (doc.RootElement.TryGetProperty("cveEmpresa", out var ce)) entidadSivilabId = $"SIV-EMP-{ce}";
                    else if (doc.RootElement.TryGetProperty("cveVacante", out var cv)) entidadSivilabId = $"SIV-VAC-{cv}";
                    else if (doc.RootElement.TryGetProperty("cveSolicitante", out var cs)) entidadSivilabId = $"SIV-CAN-{cs}";
                }
                catch { }

                var validacionResponse = await _buetService.EmitirRespuestaValidacionAsync(
                    request.Tipo ?? "",
                    request.Id,
                    estado,
                    entidadSivilabId,
                    request.MotivoRechazo);

                return Ok(new
                {
                    success = true,
                    resultado,
                    validacionResponse,
                    mensaje = $"Dictamen {validacionResponse.EstadoValidacion} emitido (CorrelationId: {validacionResponse.CorrelationId})."
                });
            }
            catch (Exception ex)
            {
                var detail = ex.InnerException?.Message ?? ex.Message;
                return BadRequest(new { success = false, message = detail });
            }
        }

        [HttpPost("descartar")]
        public async Task<IActionResult> DescartarItem([FromBody] IncorporarBuzonRequest request)
        {
            var user = User?.Identity?.Name ?? "Consejero SIVILAB";
            try
            {
                var ok = await _buetService.DescartarRegistroBuzonAsync(request.Tipo, request.Id, user);
                var estado = string.IsNullOrWhiteSpace(request.EstadoValidacion)
                    ? Sivilab.Core.DTOs.Buet.BuetEstadosValidacion.RECHAZADA
                    : request.EstadoValidacion.Trim().ToUpperInvariant();
                var validacionResponse = await _buetService.EmitirRespuestaValidacionAsync(
                    request.Tipo,
                    request.Id,
                    estado,
                    null,
                    request.MotivoRechazo);

                return Ok(new
                {
                    success = ok,
                    validacionResponse,
                    message = "Registro descartado del buzón de sincronización."
                });
            }
            catch (Exception ex)
            {
                var detail = ex.InnerException?.Message ?? ex.Message;
                return BadRequest(new { success = false, message = detail });
            }
        }

        public class DescartarLoteRequest
        {
            public string Tipo { get; set; } = string.Empty;
            public List<int> Ids { get; set; } = new();
        }

        [HttpPost("descartar-lote")]
        public async Task<IActionResult> DescartarLote([FromBody] DescartarLoteRequest request)
        {
            var user = User?.Identity?.Name ?? "Consejero SIVILAB";
            if (request == null || string.IsNullOrWhiteSpace(request.Tipo) || request.Ids == null || request.Ids.Count == 0)
            {
                return BadRequest(new { success = false, message = "Debe especificar el tipo y al menos un ID para descartar." });
            }

            try
            {
                int descartados = 0;
                foreach (var id in request.Ids.Distinct())
                {
                    var ok = await _buetService.DescartarRegistroBuzonAsync(request.Tipo, id, user);
                    if (ok) descartados++;
                }

                return Ok(new
                {
                    success = true,
                    descartados,
                    message = $"{descartados} registro(s) descartados del buzón de sincronización."
                });
            }
            catch (Exception ex)
            {
                var detail = ex.InnerException?.Message ?? ex.Message;
                return BadRequest(new { success = false, message = detail });
            }
        }
    }
}
