using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sivilab.Core.DTOs.AtencionCiudadana;
using Sivilab.Core.Interfaces;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class AtencionCiudadanaController : ControllerBase
    {
        private readonly IAtencionCiudadanaService _service;

        public AtencionCiudadanaController(IAtencionCiudadanaService service)
        {
            _service = service;
        }

        [HttpPost("memorandum/apertura")]
        public async Task<IActionResult> CrearApertura([FromBody] MemorandumAperturaDto dto)
        {
            var idGenerado = await _service.CrearAperturaAsync(dto);
            return Ok(new { IdMemorandum = idGenerado });
        }

        [HttpPost("memorandum/{id}/elementos")]
        public async Task<IActionResult> VincularElemento(int id, [FromBody] MemorandumElementoDto dto)
        {
            await _service.VincularElementoAsync(id, dto.IdPersona, dto.TipoElemento, dto.HistorialSeguimiento);
            return Ok(new { Message = "Elemento vinculado exitosamente." });
        }

        [HttpPut("memorandum/cierre")]
        public async Task<IActionResult> CerrarMemorandum([FromBody] MemorandumCierreDto dto)
        {
            await _service.CerrarMemorandumAsync(dto);
            return Ok(new { Message = "Memorándum cerrado exitosamente." });
        }

        [HttpPut("memorandum/{id}/reaperturar")]
        public async Task<IActionResult> ReaperturarMemorandum(int id)
        {
            var reopened = await _service.ReaperturarMemorandumAsync(id);
            if (!reopened)
            {
                return BadRequest(new { message = "No se pudo reaperturar el memorándum. Verifica que exista y se encuentre en estado Cerrado." });
            }
            return Ok(new { message = "Memorándum reaperturado exitosamente." });
        }

        [HttpGet("memorandum/dashboard")]
        public async Task<IActionResult> ObtenerListado([FromQuery] string? estado)
        {
            try
            {
                var listado = await _service.ObtenerListadoAsync(estado);
                return Ok(listado);
            }
            catch (System.Exception ex)
            {
                return StatusCode(500, new { message = ex.Message, inner = ex.InnerException?.Message, stackTrace = ex.StackTrace });
            }
        }

        [HttpGet("memorandum/{id}")]
        public async Task<IActionResult> ObtenerDetalleCompleto(int id)
        {
            var detalle = await _service.ObtenerDetalleCompletoAsync(id);
            if (detalle == null) return NotFound("Memorándum no encontrado.");
            return Ok(detalle);
        }

        [HttpGet("memorandum/{id}/pdf")]
        public async Task<IActionResult> ObtenerPdfExpediente(int id)
        {
            var fileBytes = await _service.GenerarPdfExpedienteAsync(id);
            if (fileBytes.Length == 0)
            {
                return BadRequest("La generación de PDF aún no está implementada por completo, pero los datos fueron recolectados.");
            }
            return File(fileBytes, "application/pdf", $"Memorandum_Expediente_{id}.pdf");
        }
    }
}
