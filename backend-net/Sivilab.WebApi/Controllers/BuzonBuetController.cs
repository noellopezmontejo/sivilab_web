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
        public IActionResult GetConfigInfo()
        {
            var config = _buetService.ObtenerConfigInfo();
            return Ok(config);
        }

        // ==========================================
        // SINCRONIZACIÓN / DESCARGA (PULL) DESDE MICROSERVICIO
        // ==========================================
        [HttpPost("sincronizar")]
        public async Task<IActionResult> SincronizarDesdeMicroservicio()
        {
            var resultado = await _buetService.DescargarDatosPendientesAsync();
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
