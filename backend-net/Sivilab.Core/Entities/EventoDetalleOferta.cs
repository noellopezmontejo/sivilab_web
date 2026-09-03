using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("EventoDetalleOferta")]
    public class EventoDetalleOferta
    {
        [Key]
        public int DetalleEventoOferta { get; set; }
        public int CveEvento { get; set; }
        public int CveVacante { get; set; }
        public int? CveUser { get; set; }
    }
}
