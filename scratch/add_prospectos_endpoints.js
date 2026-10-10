const fs = require('fs');
let fileContent = fs.readFileSync('backend-net/Sivilab.WebApi/Controllers/CallCenterController.cs', 'utf8');

// The new DTOs and endpoints
const newContent = `
        // --- INICIO MÓDULO PROSPECTOS (ATENCIÓN CIUDADANA) ---

        public class ProspectoDto
        {
            public string Nombre { get; set; } = string.Empty;
            public string? Apellidos { get; set; }
            public string? Telefono { get; set; }
            public string? Correo { get; set; }
            public int? IdOrigenProspecto { get; set; }
            public int? IdConsejeroAsignado { get; set; }
            public string? NotasOrigen { get; set; }
        }

        public class InteraccionProspectoDto
        {
            public int IdResultadoInteraccion { get; set; }
            public string? Observaciones { get; set; }
        }

        public class ConvertirProspectoDto
        {
            public int IdBuscadorConvertido { get; set; }
        }

        [HttpPost("prospectos")]
        public async Task<IActionResult> InsertarProspecto([FromBody] ProspectoDto request)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@Nombre", request.Nombre);
                parameters.Add("@Apellidos", request.Apellidos);
                parameters.Add("@Telefono", request.Telefono);
                parameters.Add("@Correo", request.Correo);
                parameters.Add("@IdOrigenProspecto", request.IdOrigenProspecto);
                parameters.Add("@IdConsejeroAsignado", request.IdConsejeroAsignado);
                parameters.Add("@NotasOrigen", request.NotasOrigen);

                var idProspecto = await connection.ExecuteScalarAsync<int>("sp_InsertarProspecto", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true, idProspecto });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al insertar prospecto", error = ex.Message });
            }
        }

        [HttpGet("prospectos")]
        public async Task<IActionResult> ObtenerProspectos([FromQuery] int? idConsejeroAsignado, [FromQuery] bool soloActivos = true)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdConsejeroAsignado", idConsejeroAsignado);
                parameters.Add("@SoloActivos", soloActivos ? 1 : 0);

                var prospectos = await connection.QueryAsync("sp_ObtenerProspectos", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true, prospectos });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al obtener prospectos", error = ex.Message });
            }
        }

        [HttpPost("prospectos/{id}/interacciones")]
        public async Task<IActionResult> RegistrarInteraccion(int id, [FromBody] InteraccionProspectoDto request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized(new { error = "Usuario no válido." });

            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdProspecto", id);
                parameters.Add("@IdConsejero", userId);
                parameters.Add("@IdResultadoInteraccion", request.IdResultadoInteraccion);
                parameters.Add("@Observaciones", request.Observaciones);

                var nuevoEstatus = await connection.ExecuteScalarAsync<int>("sp_RegistrarInteraccionProspecto", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true, nuevoEstatusId = nuevoEstatus });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al registrar interacción", error = ex.Message });
            }
        }

        [HttpPost("prospectos/{id}/convertir")]
        public async Task<IActionResult> ConvertirABuscador(int id, [FromBody] ConvertirProspectoDto request)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdProspecto", id);
                parameters.Add("@IdBuscadorConvertido", request.IdBuscadorConvertido);

                await connection.ExecuteAsync("sp_ConvertirProspectoABuscador", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al convertir prospecto", error = ex.Message });
            }
        }
        // --- FIN MÓDULO PROSPECTOS ---
`;

// Insert the new methods before the last closing brace of the class
const classEndIndex = fileContent.lastIndexOf('}');
// Need to find the second to last brace which is the class end.
// Actually, it's safer to just do an insert before the last closing brace and hope we hit the namespace close. Wait.
// C# files have: namespace { class { } }
// So we find the last '}' which is namespace, and the second last '}' which is class.
const parts = fileContent.split('}');
if (parts.length >= 3) {
    // Rejoin the parts, injecting the new content before the second to last '}'
    const beforeClassEnd = parts.slice(0, -2).join('}') + '\\n' + newContent + '\\n}';
    const finalContent = beforeClassEnd + parts.slice(-2).join('}');
    fs.writeFileSync('backend-net/Sivilab.WebApi/Controllers/CallCenterController.cs', finalContent);
} else {
    console.error("Could not find class ending");
}
