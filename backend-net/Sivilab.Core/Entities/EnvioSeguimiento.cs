using System;
using System.ComponentModel.DataAnnotations.Schema;
namespace Sivilab.Core.Entities
{
    public class EnvioSeguimiento
    {
        public int CveEnvio { get; set; }
        public int? CveSolicitante { get; set; }
        public int? CveVacante { get; set; }
        public string? NoVacante { get; set; }
        public string? NoPostulacion { get; set; }
        public DateTime? FechaEnvio { get; set; }
        public string? HoraEnvio { get; set; }
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime? FechaEnvio_dt { get; set; } // Calculated column
        public string? Colocado { get; set; }
        public DateTime? FechaCol { get; set; }
        public string? HoraCol { get; set; }
        public string? Rechazado { get; set; }
        public DateTime? FechaRechazo { get; set; }
        public string? HoraRechazo { get; set; }
        public string? Cancelado { get; set; }
        public DateTime? FechaCancelado { get; set; }
        public string? HoraCancelado { get; set; }
        public string? Observacion { get; set; }
        public int? Status { get; set; }
        public int? CveAtencion { get; set; }
        public decimal? CveSolicitud { get; set; }
        public string? CveConsejeroEnvio { get; set; }

        // Navigation
        public virtual Solicitante? Solicitante { get; set; }
        public virtual Vacante? Vacante { get; set; }
    }
}
