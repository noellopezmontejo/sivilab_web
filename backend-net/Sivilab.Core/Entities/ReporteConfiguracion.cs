namespace Sivilab.Core.Entities
{
    public class ReporteConfiguracion
    {
        public string Clave { get; set; } = string.Empty;
        public string Nombre { get; set; } = string.Empty;
        public bool UsaLogos { get; set; }
        public string PlecaPosicion { get; set; } = "PIE"; // "ENCABEZADO" or "PIE"
    }
}
