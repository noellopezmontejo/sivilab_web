using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("EventoDetalleSolicitante")]
    public class EventoDetalleSolicitante
    {
        [Key]
        public int CveEventoDetalleSolicitante { get; set; }
        public int CveEvento { get; set; }
        public int CveSolicitante { get; set; }
        public int? CveUser { get; set; }
        public DateTime? Fecha { get; set; }
        public int? CveAtencion { get; set; }
        public string? Hora { get; set; }
    }
}
