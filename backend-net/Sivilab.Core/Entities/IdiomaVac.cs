using System;

namespace Sivilab.Core.Entities
{
    public class IdiomaVac
    {
        public int CveIdiomaVac { get; set; }
        public int CveVacante { get; set; }
        public string Idioma { get; set; } = null!;
        public string Nivel { get; set; } = null!;
        public string? Certificacion { get; set; }
        public string? UrlCertificacion { get; set; }
        public DateTime FechaRegistro { get; set; } = DateTime.Now;

        public virtual Vacante? Vacante { get; set; }
    }
}
