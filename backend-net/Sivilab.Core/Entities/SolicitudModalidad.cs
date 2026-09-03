using System;

namespace Sivilab.Core.Entities
{
    public class SolicitudModalidad
    {
        public int Id { get; set; }
        public int IdSolicitud { get; set; }
        public string Modalidad { get; set; } = null!;

        // Navigation
        public virtual Solicitante? Solicitante { get; set; }
    }
}
