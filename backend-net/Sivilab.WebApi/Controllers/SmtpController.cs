using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sivilab.Core.Services;
using System;
using System.Threading.Tasks;

namespace Sivilab.WebApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SmtpController : ControllerBase
    {
        private readonly SmtpConfigService _smtpService;

        public SmtpController(SmtpConfigService smtpService)
        {
            _smtpService = smtpService;
        }

        [Authorize]
        [HttpGet("configuracion")]
        public async Task<IActionResult> GetConfiguracion()
        {
            var config = await _smtpService.ObtenerConfiguracionAsync();
            // Por seguridad, ofuscamos la contraseña al leer.
            config.Contrasena = string.IsNullOrEmpty(config.Contrasena) ? "" : "********";
            return Ok(config);
        }

        [Authorize]
        [HttpPut("configuracion")]
        public async Task<IActionResult> UpdateConfiguracion([FromBody] SmtpConfigModel request)
        {
            if (string.IsNullOrWhiteSpace(request.Host) || string.IsNullOrWhiteSpace(request.Usuario))
            {
                return BadRequest("Host y Usuario son requeridos.");
            }

            // Si envían la contraseña ofuscada, mantenemos la anterior
            if (request.Contrasena == "********" || string.IsNullOrWhiteSpace(request.Contrasena))
            {
                var oldConfig = await _smtpService.ObtenerConfiguracionAsync();
                request.Contrasena = oldConfig.Contrasena;
            }

            await _smtpService.GuardarConfiguracionAsync(request);
            
            // Retornamos sin contraseña
            request.Contrasena = "********";
            return Ok(new { success = true, config = request });
        }
        [Authorize]
        [HttpPost("test")]
        public async Task<IActionResult> TestSmtpConnection([FromBody] System.Collections.Generic.Dictionary<string, string> request, [FromServices] Sivilab.Core.Services.IEmailService emailService)
        {
            if (!request.ContainsKey("destinatario") || string.IsNullOrWhiteSpace(request["destinatario"])) 
                return BadRequest("Falta el destinatario.");

            try
            {
                var body = "<h3>Prueba de Configuración SMTP</h3><p>Si recibes este correo, tu configuración SMTP en el sistema de SIVILAB es correcta.</p>";
                await emailService.EnviarCorreoAsync(request["destinatario"], "Prueba de Servidor SMTP - SIVILAB", body);
                return Ok(new { success = true, message = "Correo de prueba enviado con éxito." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }
    }
}
