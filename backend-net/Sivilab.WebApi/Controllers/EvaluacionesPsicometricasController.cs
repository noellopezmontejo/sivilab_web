using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.DTOs;
using Sivilab.Infrastructure.Data;
using System.Text.Json;
using Microsoft.Data.SqlClient;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/buscadores/{seekerId}/psicometria")]
    [Authorize]
    public class EvaluacionesPsicometricasController : ControllerBase
    {
        private readonly IWebHostEnvironment _environment;
        private readonly SivilabDbContext _context;

        public EvaluacionesPsicometricasController(IWebHostEnvironment environment, SivilabDbContext context)
        {
            _environment = environment;
            _context = context;
        }

        private string GetValparUploadsDir()
        {
            var path = Path.Combine(_environment.ContentRootPath, "wwwroot", "uploads", "valpar");
            if (!Directory.Exists(path))
            {
                Directory.CreateDirectory(path);
            }
            return path;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(int seekerId)
        {
            try
            {
                var sql = "EXEC sp_Psicometria_ConsultarTodo @CveSolicitante = @p0";
                var items = await _context.Database.SqlQueryRaw<EvaluacionPsicometricaDto>(sql, seekerId).ToListAsync();
                
                return Ok(items);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al consultar psicometría: " + ex.Message });
            }
        }

        [HttpGet("{tipo}")]
        public async Task<IActionResult> GetByTipo(int seekerId, string tipo)
        {
            try
            {
                var sql = "EXEC sp_Psicometria_ConsultarPorTipo @CveSolicitante = @p0, @TipoPrueba = @p1";
                var items = await _context.Database.SqlQueryRaw<EvaluacionPsicometricaDto>(sql, seekerId, tipo.ToUpper()).ToListAsync();
                
                var item = items.FirstOrDefault();
                if (item == null)
                {
                    return NotFound(new { message = $"No se encontró la prueba {tipo} para el buscador." });
                }

                return Ok(item);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al obtener prueba: " + ex.Message });
            }
        }

        [HttpPost]
        public async Task<IActionResult> Save(int seekerId, [FromBody] EvaluacionPsicometricaDto dto)
        {
            try
            {
                if (dto == null || string.IsNullOrWhiteSpace(dto.TipoPrueba))
                {
                    return BadRequest(new { message = "Datos de prueba inválidos." });
                }

                dto.CveSolicitante = seekerId;
                dto.TipoPrueba = dto.TipoPrueba.ToUpper();
                if (dto.FechaAplicacion == null) dto.FechaAplicacion = DateTime.Now;
                
                var evaluador = User.Identity?.Name;

                var sql = @"EXEC sp_Psicometria_Guardar 
                    @CveSolicitante = @p0, 
                    @TipoPrueba = @p1, 
                    @FechaAplicacion = @p2, 
                    @Coeficiente = @p3, 
                    @RangoResultado = @p4, 
                    @InterpretacionProfesional = @p5, 
                    @DocumentoUrl = @p6, 
                    @DocumentoNombre = @p7, 
                    @EvaluadorUser = @p8, 
                    @PuntajesJson = @p9";

                await _context.Database.ExecuteSqlRawAsync(sql, 
                    dto.CveSolicitante, 
                    dto.TipoPrueba, 
                    dto.FechaAplicacion,
                    dto.Coeficiente ?? (object)DBNull.Value,
                    dto.RangoResultado ?? (object)DBNull.Value,
                    dto.InterpretacionProfesional ?? (object)DBNull.Value,
                    dto.DocumentoUrl ?? (object)DBNull.Value,
                    dto.DocumentoNombre ?? (object)DBNull.Value,
                    evaluador ?? (object)DBNull.Value,
                    dto.PuntajesJsonRaw ?? (object)DBNull.Value
                );

                return Ok(dto);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al guardar prueba psicométrica: " + ex.Message });
            }
        }

        [HttpPost("{tipo}/upload")]
        public async Task<IActionResult> UploadPsicometriaDoc(int seekerId, string tipo, IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(new { message = "No se adjuntó ningún archivo." });
                }

                var allowedExtensions = new[] { ".pdf", ".jpg", ".jpeg", ".png" };
                var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
                if (!allowedExtensions.Contains(ext))
                {
                    return BadRequest(new { message = "Formato no permitido. Solo PDF, JPG o PNG." });
                }

                var cleanTipo = tipo.ToUpper();
                var uploadsDir = GetValparUploadsDir();
                var fileName = $"{cleanTipo.ToLower()}_{seekerId}_{DateTime.Now:yyyyMMddHHmmss}{ext}";
                var filePath = Path.Combine(uploadsDir, fileName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                var fileUrl = $"/uploads/valpar/{fileName}";
                
                // Get existing dto if any
                var getSql = "EXEC sp_Psicometria_ConsultarPorTipo @CveSolicitante = @p0, @TipoPrueba = @p1";
                var items = await _context.Database.SqlQueryRaw<EvaluacionPsicometricaDto>(getSql, seekerId, cleanTipo).ToListAsync();
                var dto = items.FirstOrDefault() ?? new EvaluacionPsicometricaDto { CveSolicitante = seekerId, TipoPrueba = cleanTipo };
                
                dto.DocumentoUrl = fileUrl;
                dto.DocumentoNombre = file.FileName;
                
                var evaluador = User.Identity?.Name;

                var saveSql = @"EXEC sp_Psicometria_Guardar 
                    @CveSolicitante = @p0, 
                    @TipoPrueba = @p1, 
                    @DocumentoUrl = @p2, 
                    @DocumentoNombre = @p3,
                    @EvaluadorUser = @p4";

                await _context.Database.ExecuteSqlRawAsync(saveSql, 
                    seekerId, 
                    cleanTipo, 
                    fileUrl,
                    file.FileName,
                    evaluador ?? (object)DBNull.Value
                );

                return Ok(new { url = fileUrl, nombre = file.FileName, dto });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error al subir documento {tipo}: " + ex.Message });
            }
        }

        [HttpPost("valpar/upload")]
        public Task<IActionResult> UploadValparDoc(int seekerId, IFormFile file)
        {
            return UploadPsicometriaDoc(seekerId, "VALPAR", file);
        }

        [HttpDelete("{tipo}")]
        public async Task<IActionResult> Delete(int seekerId, string tipo)
        {
            try
            {
                var sql = "EXEC sp_Psicometria_Eliminar @CveSolicitante = @p0, @TipoPrueba = @p1";
                await _context.Database.ExecuteSqlRawAsync(sql, seekerId, tipo.ToUpper());

                return Ok(new { message = $"Prueba {tipo} eliminada correctamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al eliminar prueba: " + ex.Message });
            }
        }
    }
}
