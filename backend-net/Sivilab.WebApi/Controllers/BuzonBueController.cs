using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Infrastructure.Data;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Data;
using Microsoft.Data.SqlClient;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BuzonBueController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public BuzonBueController(SivilabDbContext context)
        {
            _context = context;
        }

        public class UpdateEstatusRequest
        {
            public string Estatus { get; set; } = null!;
        }

        public class PendienteItem
        {
            public int Id { get; set; }
            public int IdBue { get; set; }
            public string Referencia { get; set; } = null!;
            public string JsonData { get; set; } = null!;
            public string Estatus { get; set; } = null!;
        }

        [HttpGet("empresas")]
        public async Task<IActionResult> GetEmpresasPendientes()
        {
            var results = new List<PendienteItem>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "sp_Bue_Buzon_ListarEmpresas";
                command.CommandType = CommandType.StoredProcedure;
                _context.Database.OpenConnection();
                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        results.Add(new PendienteItem
                        {
                            Id = reader.GetInt32(0),
                            IdBue = reader.GetInt32(1),
                            Referencia = reader.IsDBNull(3) ? "" : reader.GetString(3),
                            JsonData = reader.GetString(4),
                            Estatus = reader.GetString(5)
                        });
                    }
                }
            }
            return Ok(results);
        }

        [HttpPut("empresas/{id}/estatus")]
        public async Task<IActionResult> UpdateEmpresaEstatus(int id, [FromBody] UpdateEstatusRequest request)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusEmpresa @p0, @p1",
                id, request.Estatus);
            return Ok(new { message = "Estatus actualizado" });
        }

        [HttpGet("vacantes")]
        public async Task<IActionResult> GetVacantesPendientes()
        {
            var results = new List<PendienteItem>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "sp_Bue_Buzon_ListarVacantes";
                command.CommandType = CommandType.StoredProcedure;
                _context.Database.OpenConnection();
                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        results.Add(new PendienteItem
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
        public async Task<IActionResult> UpdateVacanteEstatus(int id, [FromBody] UpdateEstatusRequest request)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusVacante @p0, @p1",
                id, request.Estatus);
            return Ok(new { message = "Estatus actualizado" });
        }

        [HttpGet("solicitantes")]
        public async Task<IActionResult> GetSolicitantesPendientes()
        {
            var results = new List<PendienteItem>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "sp_Bue_Buzon_ListarSolicitantes";
                command.CommandType = CommandType.StoredProcedure;
                _context.Database.OpenConnection();
                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        results.Add(new PendienteItem
                        {
                            Id = reader.GetInt32(0),
                            IdBue = reader.GetInt32(1),
                            Referencia = reader.IsDBNull(3) ? "" : reader.GetString(3),
                            JsonData = reader.GetString(4),
                            Estatus = reader.GetString(5)
                        });
                    }
                }
            }
            return Ok(results);
        }

        [HttpPut("solicitantes/{id}/estatus")]
        public async Task<IActionResult> UpdateSolicitanteEstatus(int id, [FromBody] UpdateEstatusRequest request)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusSolicitante @p0, @p1",
                id, request.Estatus);
            return Ok(new { message = "Estatus actualizado" });
        }
    }
}
