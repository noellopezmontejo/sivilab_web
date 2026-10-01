using System;

namespace Sivilab.Core.DTOs
{
    public class EvaluacionPsicometricaDto
    {
        public int Id { get; set; }
        public int CveSolicitante { get; set; }
        public string TipoPrueba { get; set; } = string.Empty; // TERMAN, ZIVAC, LIFO, VALPAR
        public DateTime? FechaAplicacion { get; set; } = DateTime.Now;
        public string? Coeficiente { get; set; }
        public string? RangoResultado { get; set; }
        public string? InterpretacionProfesional { get; set; }
        public string? DocumentoUrl { get; set; }
        public string? DocumentoNombre { get; set; }
        public string? EvaluadorUser { get; set; }
        public DateTime? FechaRegistro { get; set; } = DateTime.Now;

        // Propiedad que lee EntityFramework desde SQL
        [System.Text.Json.Serialization.JsonIgnore]
        public string? PuntajesJsonRaw { get; set; }

        // Propiedad dinámica que se envía al Frontend
        [System.ComponentModel.DataAnnotations.Schema.NotMapped]
        public object? Puntajes
        {
            get
            {
                if (string.IsNullOrEmpty(PuntajesJsonRaw)) return null;
                try
                {
                    return System.Text.Json.JsonSerializer.Deserialize<object>(PuntajesJsonRaw);
                }
                catch
                {
                    return null;
                }
            }
            set
            {
                if (value == null)
                    PuntajesJsonRaw = null;
                else
                    PuntajesJsonRaw = System.Text.Json.JsonSerializer.Serialize(value);
            }
        }
    }
}
