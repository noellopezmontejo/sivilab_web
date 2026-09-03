using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Hosting;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ReportesConfigController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly IWebHostEnvironment _env;

        public ReportesConfigController(SivilabDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        [HttpGet]
        public async Task<IActionResult> GetReportes()
        {
            var reportes = await _context.ReporteConfiguraciones.ToListAsync();
            return Ok(reportes);
        }

        [HttpPut("{clave}")]
        public async Task<IActionResult> UpdateReporte(string clave, [FromBody] UpdateReporteRequest request)
        {
            var reporte = await _context.ReporteConfiguraciones.FindAsync(clave);
            if (reporte == null)
            {
                return NotFound();
            }

            reporte.UsaLogos = request.UsaLogos;
            if (!string.IsNullOrEmpty(request.PlecaPosicion))
            {
                reporte.PlecaPosicion = request.PlecaPosicion;
            }
            await _context.SaveChangesAsync();

            return Ok(reporte);
        }

        [HttpPost("logos")]
        public async Task<IActionResult> UploadLogos(IFormFile? logoIzquierdo, IFormFile? logoDerecho, IFormFile? pleca, IFormFile? favicon)
        {
            var webRootPath = _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
            var uploadsFolder = Path.Combine(webRootPath, "uploads", "logos");
            
            if (!Directory.Exists(uploadsFolder))
            {
                Directory.CreateDirectory(uploadsFolder);
            }

            if (logoIzquierdo != null)
            {
                var filePath = Path.Combine(uploadsFolder, "logo_izq.png");
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await logoIzquierdo.CopyToAsync(stream);
                }
            }

            if (logoDerecho != null)
            {
                var filePath = Path.Combine(uploadsFolder, "logo_der.png");
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await logoDerecho.CopyToAsync(stream);
                }
            }
            
            if (pleca != null)
            {
                var filePath = Path.Combine(uploadsFolder, "pleca.png");
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await pleca.CopyToAsync(stream);
                }
            }

            if (favicon != null)
            {
                var filePath = Path.Combine(uploadsFolder, "favicon.png");
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await favicon.CopyToAsync(stream);
                }
            }

            return Ok(new { message = "Logos actualizados correctamente" });
        }
    }

    public class UpdateReporteRequest
    {
        public bool UsaLogos { get; set; }
        public string PlecaPosicion { get; set; } = "PIE";
    }
}
