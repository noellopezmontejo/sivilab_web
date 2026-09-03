using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Infrastructure.Data;
using System.Text.Json;
using System.Threading.Tasks;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/bue-webhooks")]
    // [Authorize(AuthenticationSchemes = "ApiKey")] // Implement basic Auth if requested
    public class BueIntegrationController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public BueIntegrationController(SivilabDbContext context)
        {
            _context = context;
        }

        public class BueEmpresaWebhookRequest
        {
            public int IdBue { get; set; }
            public string RFC { get; set; } = null!;
            public string RazonSocial { get; set; } = null!;
            public object JsonData { get; set; } = null!;
        }

        public class BueVacanteWebhookRequest
        {
            public int IdBue { get; set; }
            public string Titulo { get; set; } = null!;
            public int IdEmpresaSivilab { get; set; }
            public object JsonData { get; set; } = null!;
        }

        public class BueSolicitanteWebhookRequest
        {
            public int IdBue { get; set; }
            public string CURP { get; set; } = null!;
            public string NombreCompleto { get; set; } = null!;
            public object JsonData { get; set; } = null!;
        }

        [HttpPost("empresas")]
        public async Task<IActionResult> RecibirEmpresa([FromBody] BueEmpresaWebhookRequest request)
        {
            string jsonData = JsonSerializer.Serialize(request.JsonData);

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_RecibirEmpresa @p0, @p1, @p2, @p3",
                request.IdBue, request.RFC, request.RazonSocial, jsonData);

            return Ok(new { message = "Webhook procesado exitosamente (enviado a buzón)." });
        }

        [HttpPost("vacantes")]
        public async Task<IActionResult> RecibirVacante([FromBody] BueVacanteWebhookRequest request)
        {
            string jsonData = JsonSerializer.Serialize(request.JsonData);

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_RecibirVacante @p0, @p1, @p2, @p3",
                request.IdBue, request.Titulo, request.IdEmpresaSivilab, jsonData);

            return Ok(new { message = "Webhook procesado exitosamente (enviado a buzón)." });
        }

        [HttpPost("solicitantes")]
        public async Task<IActionResult> RecibirSolicitante([FromBody] BueSolicitanteWebhookRequest request)
        {
            string jsonData = JsonSerializer.Serialize(request.JsonData);

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_RecibirSolicitante @p0, @p1, @p2, @p3",
                request.IdBue, request.CURP, request.NombreCompleto, jsonData);

            return Ok(new { message = "Webhook procesado exitosamente (enviado a buzón)." });
        }
    }
}
