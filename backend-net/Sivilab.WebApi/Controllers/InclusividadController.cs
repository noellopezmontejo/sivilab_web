using Microsoft.AspNetCore.Mvc;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/inclusividad")]
    public class InclusividadController : ControllerBase
    {
        private static readonly Dictionary<string, string> SugerenciasInclusivas = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            { "enfermera", "Personal de Enfermería" },
            { "enfermero", "Personal de Enfermería" },
            { "director", "Dirección" },
            { "directora", "Dirección" },
            { "gerente", "Gerencia" }, // Even though gerente can be neutral, sometimes gerencia is preferred.
            { "secretaria", "Personal de Secretariado" },
            { "secretario", "Personal de Secretariado" },
            { "vendedor", "Personal de Ventas" },
            { "vendedora", "Personal de Ventas" },
            { "maestro", "Personal Docente" },
            { "maestra", "Personal Docente" },
            { "abogado", "Profesional del Derecho" },
            { "abogada", "Profesional del Derecho" },
            { "ingeniero", "Profesional de Ingeniería" },
            { "ingeniera", "Profesional de Ingeniería" },
            { "arquitecto", "Profesional de Arquitectura" },
            { "arquitecta", "Profesional de Arquitectura" },
            { "médico", "Personal Médico" },
            { "doctor", "Personal Médico" },
            { "doctora", "Personal Médico" },
            { "jefe", "Jefatura" },
            { "jefa", "Jefatura" }
        };

        [HttpGet("sugerir-titulo")]
        public IActionResult SugerirTitulo([FromQuery] string query)
        {
            if (string.IsNullOrWhiteSpace(query))
                return Ok(new { sugerencia = (string?)null });

            // Normalize input somewhat
            var term = query.Trim().ToLowerInvariant();

            // Simple exact matching or token matching for the mock
            // In a real app, this could use AI or a more complex NLP
            foreach (var kvp in SugerenciasInclusivas)
            {
                // If the query contains the biased term as a whole word
                if (term.Contains(kvp.Key))
                {
                    // Check if it's a whole word match to avoid matching "directorio" with "director"
                    var words = term.Split(new[] { ' ', ',', '.', ';' }, StringSplitOptions.RemoveEmptyEntries);
                    if (words.Contains(kvp.Key))
                    {
                        return Ok(new { sugerencia = kvp.Value });
                    }
                }
            }

            return Ok(new { sugerencia = (string?)null });
        }
    }
}
