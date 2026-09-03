using System;

namespace Sivilab.Core.Entities
{
    public class CitaSolicitante
    {
        public int CveCita { get; set; }
        public int? CveSolicitante { get; set; }
        public int? CveUnOperativa { get; set; }
        public int? CveHorario { get; set; }
        public DateTime? Fecha { get; set; }
        public int? CveEstatus { get; set; }
        public int? CveOrigen { get; set; }

        public int? CveUserConsejero { get; set; }

        // New form fields
        public int? CveTipoCita { get; set; }
        public int? ChkEvento { get; set; }
        public int? CveEvento { get; set; }
        public string? Observaciones { get; set; }

        // Navigation
        public virtual Solicitante? Solicitante { get; set; }
        public virtual User? Consejero { get; set; }
    }
}
