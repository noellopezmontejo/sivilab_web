using System;

namespace Sivilab.Core.Entities
{
    public class SolicitanteObservacion
    {
        public int CveObservacion { get; set; }
        public int CveAtencion { get; set; }
        public int? CveSolicitante { get; set; }
        public DateTime? Fecha { get; set; }
        public string? Hora { get; set; }
        public string? Observacion { get; set; }
        public int? CveUser { get; set; }
        public int? CveUserUltimo { get; set; }
        public string? UltimoTexto { get; set; }
        public string? Fechas { get; set; }
        public int? CveEstatus { get; set; }
        public int? CveSolicitud { get; set; }

        // Navigation
        public virtual Solicitante? Solicitante { get; set; }
        public virtual AtencionSolicitante? AtencionSolicitante { get; set; }
    }
}
