using System;

namespace Sivilab.Core.Entities
{
    public class SolicitudHabilidad
    {
        public int Id { get; set; }
        public int IdSolicitud { get; set; }
        public int IdHabilidad { get; set; }

        // Navigation
        public virtual Solicitante? Solicitante { get; set; }
    }
}
