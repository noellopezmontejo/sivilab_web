using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sivilab.Core.DTOs.Admin;
using Sivilab.Core.Interfaces;
using System;
using System.Threading.Tasks;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    // [Authorize] // Asumiendo que se debe proteger, quitar si hay problemas de Auth por ahora
    public class FuncionarioController : ControllerBase
    {
        private readonly IFuncionarioService _service;

        public FuncionarioController(IFuncionarioService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> Get([FromQuery] bool incluirInactivos = true)
        {
            try
            {
                var listado = await _service.ObtenerListadoAsync(incluirInactivos);
                return Ok(new { success = true, data = listado });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al obtener la lista de funcionarios", error = ex.Message });
            }
        }

        [HttpPost]
        public async Task<IActionResult> Post([FromBody] FuncionarioDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var id = await _service.CrearAsync(request);
                return Ok(new { success = true, idFuncionario = id, message = "Funcionario creado exitosamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al crear funcionario", error = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Put(int id, [FromBody] FuncionarioDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (id != request.IdFuncionario)
            {
                return BadRequest(new { success = false, message = "El ID del parámetro no coincide con el objeto." });
            }

            try
            {
                await _service.ActualizarAsync(request);
                return Ok(new { success = true, message = "Funcionario actualizado exitosamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al actualizar funcionario", error = ex.Message });
            }
        }

        [HttpPatch("{id}/toggle-estado")]
        public async Task<IActionResult> ToggleEstado(int id)
        {
            try
            {
                await _service.AlternarEstadoAsync(id);
                return Ok(new { success = true, message = "Estado modificado exitosamente." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al cambiar el estado del funcionario", error = ex.Message });
            }
        }
    }
}
