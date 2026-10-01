using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Infrastructure.Data;
using System.Security.Claims;
using System.Linq;
using System.Threading.Tasks;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NotificacionesController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public NotificacionesController(SivilabDbContext context)
        {
            _context = context;
        }

        [HttpGet("consejeros")]
        public async Task<IActionResult> GetNotificacionesConsejero()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            var notifs = await _context.NotificacionesConsejeros
                .Where(n => n.CveUser == userId)
                .OrderByDescending(n => n.Fecha)
                .Take(50)
                .ToListAsync();

            return Ok(notifs);
        }

        [HttpPut("consejeros/{id}/leer")]
        public async Task<IActionResult> MarcarLeida(int id)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized(new { error = "Usuario no autorizado." });
            }

            var notif = await _context.NotificacionesConsejeros
                .FirstOrDefaultAsync(n => n.Id == id && n.CveUser == userId);

            if (notif == null)
            {
                return NotFound(new { error = "Notificación no encontrada." });
            }

            notif.Leida = true;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Notificación marcada como leída." });
        }
    }
}
