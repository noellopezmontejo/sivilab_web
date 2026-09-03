using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Infrastructure.Data;
using Sivilab.WebApi.Models;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    // [Authorize] // Uncomment if needed to restrict globally
    public class TareasRolesController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public TareasRolesController(SivilabDbContext context)
        {
            _context = context;
        }

        [HttpGet("tareas")]
        public async Task<IActionResult> ObtenerTareas()
        {
            try
            {
                var tareas = await _context.Database.SqlQueryRaw<CatTarea>("EXEC sp_ObtenerTareas").ToListAsync();
                return Ok(tareas);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al obtener tareas: " + ex.Message });
            }
        }

        [HttpGet("{roleId}")]
        public async Task<IActionResult> ObtenerTareasPorRol(int roleId)
        {
            try
            {
                var tareas = await _context.Database.SqlQueryRaw<CatTarea>("EXEC sp_ObtenerTareasPorRol @IdRol = {0}", roleId).ToListAsync();
                return Ok(tareas);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al obtener tareas por rol: " + ex.Message });
            }
        }

        [HttpPost("{roleId}/asignar/{tareaId}")]
        public async Task<IActionResult> AsignarTareaRol(int roleId, int tareaId)
        {
            try
            {
                await _context.Database.ExecuteSqlRawAsync("EXEC sp_AsignarTareaRol @IdRol = {0}, @IdTarea = {1}", roleId, tareaId);
                return Ok(new { message = "Tarea asignada correctamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al asignar tarea al rol: " + ex.Message });
            }
        }

        [HttpPost("{roleId}/remover/{tareaId}")]
        public async Task<IActionResult> RemoverTareaRol(int roleId, int tareaId)
        {
            try
            {
                await _context.Database.ExecuteSqlRawAsync("EXEC sp_RemoverTareaRol @IdRol = {0}, @IdTarea = {1}", roleId, tareaId);
                return Ok(new { message = "Tarea removida correctamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al remover tarea del rol: " + ex.Message });
            }
        }
    }
}
