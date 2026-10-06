using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Data.SqlClient;
using Dapper;
using System.Threading.Tasks;
using System;
using Microsoft.AspNetCore.Authorization;

namespace Sivilab.WebApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PortalController : ControllerBase
    {
        private readonly string _connectionString;

        public PortalController(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
        }

        [HttpGet("politicas")]
        public async Task<IActionResult> ObtenerPoliticas()
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var valorHtml = await connection.QueryFirstOrDefaultAsync<string>(
                    "sp_ObtenerPoliticas", 
                    commandType: System.Data.CommandType.StoredProcedure);
                    
                return Ok(new { success = true, politicas = valorHtml ?? "" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al obtener políticas", error = ex.Message });
            }
        }

        [Authorize]
        [HttpPut("politicas")]
        public async Task<IActionResult> ActualizarPoliticas([FromBody] ActualizarPoliticasRequest req)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@ValorHTML", req.ValorHTML);
                await connection.ExecuteAsync("sp_ActualizarPoliticas", parameters, commandType: System.Data.CommandType.StoredProcedure);
                
                return Ok(new { success = true, message = "Políticas actualizadas correctamente" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al actualizar políticas", error = ex.Message });
            }
        }

        [HttpPost("ayuda")]
        public async Task<IActionResult> RegistrarAyuda([FromBody] RegistrarAyudaRequest req)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@Asunto", req.Asunto);
                parameters.Add("@NombreCompleto", req.NombreCompleto);
                parameters.Add("@CorreoElectronico", req.CorreoElectronico);
                parameters.Add("@Mensaje", req.Mensaje);

                var idMensaje = await connection.QuerySingleOrDefaultAsync<int>("sp_RegistrarMensajeAyuda", parameters, commandType: System.Data.CommandType.StoredProcedure);
                
                return Ok(new { success = true, id = idMensaje });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al registrar solicitud de ayuda", error = ex.Message });
            }
        }
    }

    public class ActualizarPoliticasRequest
    {
        public string ValorHTML { get; set; }
    }

    public class RegistrarAyudaRequest
    {
        public string Asunto { get; set; }
        public string NombreCompleto { get; set; }
        public string CorreoElectronico { get; set; }
        public string Mensaje { get; set; }
    }
}
