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
                        results.Add(new BuetPendienteItemDto
                        {
                            Id = reader.GetInt32(0),
                            IdBue = reader.GetInt32(1),
                            Referencia = reader.IsDBNull(3) ? (reader.IsDBNull(2) ? "" : reader.GetString(2)) : reader.GetString(3),
                            JsonData = reader.GetString(4),
                            Estatus = reader.GetString(5)
                        });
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
                        results.Add(new BuetPendienteItemDto
                        {
                            Id = reader.GetInt32(0),
                            IdBue = reader.GetInt32(1),
                            Referencia = reader.IsDBNull(2) ? "" : reader.GetString(2),
                            JsonData = reader.GetString(4),
                            Estatus = reader.GetString(5)
                        });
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
                        results.Add(new BuetPendienteItemDto
                        {
                            Id = reader.GetInt32(0),
                            IdBue = reader.GetInt32(1),
                            Referencia = reader.IsDBNull(3) ? (reader.IsDBNull(2) ? "" : reader.GetString(2)) : reader.GetString(3),
                            JsonData = reader.GetString(4),
                            Estatus = reader.GetString(5)
                        });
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

            var rawJson = dto.RawJson ?? (dto.Payload.HasValue ? dto.Payload.Value.GetRawText() : System.Text.Json.JsonSerializer.Serialize(dto));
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

            var rawJson = dto.RawJson ?? (dto.Payload.HasValue ? dto.Payload.Value.GetRawText() : System.Text.Json.JsonSerializer.Serialize(dto));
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

            var rawJson = dto.RawJson ?? (dto.Payload.HasValue ? dto.Payload.Value.GetRawText() : System.Text.Json.JsonSerializer.Serialize(dto));
            var idBuzon = await _buetService.RecibirSolicitanteDirectaAsync(dto.IdBue, dto.CURP, dto.NombreCompleto, rawJson);

            return Ok(new { message = "Solicitante recibido correctamente en Buzón BUET", idBuzon });
        }
    }
}
