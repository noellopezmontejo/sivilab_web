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
                    @CveSolicitante = @CveSolicitante, 
                    @TipoPrueba = @TipoPrueba, 
                    @FechaAplicacion = @FechaAplicacion, 
                    @Coeficiente = @Coeficiente, 
                    @RangoResultado = @RangoResultado, 
                    @InterpretacionProfesional = @InterpretacionProfesional, 
                    @DocumentoUrl = @DocumentoUrl, 
                    @DocumentoNombre = @DocumentoNombre, 
                    @EvaluadorUser = @EvaluadorUser, 
                    @PuntajesJson = @PuntajesJson";

                var parameters = new[]
                {
                    new SqlParameter("@CveSolicitante", dto.CveSolicitante),
                    new SqlParameter("@TipoPrueba", dto.TipoPrueba),
                    new SqlParameter("@FechaAplicacion", (object?)dto.FechaAplicacion ?? DBNull.Value),
                    new SqlParameter("@Coeficiente", (object?)dto.Coeficiente ?? DBNull.Value),
                    new SqlParameter("@RangoResultado", (object?)dto.RangoResultado ?? DBNull.Value),
                    new SqlParameter("@InterpretacionProfesional", (object?)dto.InterpretacionProfesional ?? DBNull.Value),
                    new SqlParameter("@DocumentoUrl", (object?)dto.DocumentoUrl ?? DBNull.Value),
                    new SqlParameter("@DocumentoNombre", (object?)dto.DocumentoNombre ?? DBNull.Value),
                    new SqlParameter("@EvaluadorUser", (object?)evaluador ?? DBNull.Value),
                    new SqlParameter("@PuntajesJson", (object?)dto.PuntajesJsonRaw ?? DBNull.Value)
                };

                await _context.Database.ExecuteSqlRawAsync(sql, parameters);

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

                const long maxFileBytes = 10 * 1024 * 1024; // 10 MB
                if (file.Length > maxFileBytes)
                {
                    return BadRequest(new { message = "El archivo excede el tamaño máximo permitido de 10 MB." });
                }

                var allowedExtensions = new[] { ".pdf", ".jpg", ".jpeg", ".png" };
                var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
                if (!allowedExtensions.Contains(ext))
                {
                    return BadRequest(new { message = "Formato no permitido. Solo PDF, JPG o PNG." });
                }

                // Validar firma binaria (magic bytes) del archivo
                using (var headerStream = file.OpenReadStream())
                {
                    var header = new byte[4];
                    int read = await headerStream.ReadAsync(header, 0, header.Length);
                    bool isValidSignature = ext switch
                    {
                        ".pdf" => read >= 4 && header[0] == 0x25 && header[1] == 0x50 && header[2] == 0x44 && header[3] == 0x46, // %PDF
                        ".jpg" or ".jpeg" => read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
                        ".png" => read >= 4 && header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47,
                        _ => false
                    };
                    if (!isValidSignature)
                    {
                        return BadRequest(new { message = "El contenido del archivo no corresponde con la extensión declarada." });
                    }
                }

                var cleanTipo = System.Text.RegularExpressions.Regex.Replace(tipo ?? "", "[^A-Za-z0-9_-]", "").ToUpper();
                if (string.IsNullOrWhiteSpace(cleanTipo))
                {
                    return BadRequest(new { message = "Tipo de evaluación inválido." });
                }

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
                    @CveSolicitante = @CveSolicitante, 
                    @TipoPrueba = @TipoPrueba, 
                    @DocumentoUrl = @DocumentoUrl, 
                    @DocumentoNombre = @DocumentoNombre,
                    @EvaluadorUser = @EvaluadorUser";

                var uploadParameters = new[]
                {
                    new SqlParameter("@CveSolicitante", seekerId),
                    new SqlParameter("@TipoPrueba", cleanTipo),
                    new SqlParameter("@DocumentoUrl", (object?)fileUrl ?? DBNull.Value),
                    new SqlParameter("@DocumentoNombre", (object?)file.FileName ?? DBNull.Value),
                    new SqlParameter("@EvaluadorUser", (object?)evaluador ?? DBNull.Value)
                };

                await _context.Database.ExecuteSqlRawAsync(saveSql, uploadParameters);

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

        [HttpDelete("{tipo}/documento")]
        public async Task<IActionResult> DeleteDocumento(int seekerId, string tipo)
        {
            try
            {
                var cleanTipo = tipo.ToUpper();

                // Consultar registro actual mediante Stored Procedure
                var getSql = "EXEC sp_Psicometria_ConsultarPorTipo @CveSolicitante = @p0, @TipoPrueba = @p1";
                var items = await _context.Database.SqlQueryRaw<EvaluacionPsicometricaDto>(getSql, seekerId, cleanTipo).ToListAsync();
                var existing = items.FirstOrDefault();

                if (existing == null)
                {
                    return NotFound(new { message = "No se encontró registro para la prueba especificada." });
                }

                // Si existe el archivo físico en el servidor, eliminarlo
                if (!string.IsNullOrEmpty(existing.DocumentoUrl))
                {
                    try
                    {
                        var uploadsDir = GetValparUploadsDir();
                        var fileName = Path.GetFileName(existing.DocumentoUrl);
                        var fullPath = Path.Combine(uploadsDir, fileName);
                        if (System.IO.File.Exists(fullPath))
                        {
                            System.IO.File.Delete(fullPath);
                        }
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[Psicometria] Advertencia al borrar archivo físico: {ex.Message}");
                    }
                }

                // Si es VALPAR y no contiene interpretación textual, se elimina el registro por completo
                if (cleanTipo == "VALPAR" && string.IsNullOrWhiteSpace(existing.InterpretacionProfesional))
                {
                    var delSql = "EXEC sp_Psicometria_Eliminar @CveSolicitante = @p0, @TipoPrueba = @p1";
                    await _context.Database.ExecuteSqlRawAsync(delSql, seekerId, cleanTipo);
                }
                else
                {
                    // Si contiene datos de la prueba o interpretación, limpiar únicamente el documento mediante SP
                    var saveSql = @"EXEC sp_Psicometria_Guardar 
                        @CveSolicitante = @CveSolicitante, 
                        @TipoPrueba = @TipoPrueba, 
                        @InterpretacionProfesional = @InterpretacionProfesional, 
                        @DocumentoUrl = @DocumentoUrl, 
                        @DocumentoNombre = @DocumentoNombre,
                        @EvaluadorUser = @EvaluadorUser,
                        @PuntajesJson = @PuntajesJson";

                    var parameters = new[]
                    {
                        new SqlParameter("@CveSolicitante", seekerId),
                        new SqlParameter("@TipoPrueba", cleanTipo),
                        new SqlParameter("@InterpretacionProfesional", (object?)existing.InterpretacionProfesional ?? DBNull.Value),
                        new SqlParameter("@DocumentoUrl", ""),
                        new SqlParameter("@DocumentoNombre", ""),
                        new SqlParameter("@EvaluadorUser", (object?)User.Identity?.Name ?? (object?)existing.EvaluadorUser ?? DBNull.Value),
                        new SqlParameter("@PuntajesJson", (object?)existing.PuntajesJsonRaw ?? DBNull.Value)
                    };

                    await _context.Database.ExecuteSqlRawAsync(saveSql, parameters);
                }

                return Ok(new { message = $"Documento de la prueba {tipo} eliminado exitosamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al eliminar documento: " + ex.Message });
            }
        }
    }
}
