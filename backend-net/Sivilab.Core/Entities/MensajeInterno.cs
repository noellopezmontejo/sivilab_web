using System;

namespace Sivilab.Core.Entities
{
    public class MensajeInterno
    {
        public int Id { get; set; }
        public int? RemitenteId { get; set; }
        public string? RemitenteType { get; set; }
        public int? DestinatarioId { get; set; }
        public string? DestinatarioType { get; set; }
        public string? Asunto { get; set; }
        public string? Mensaje { get; set; }
        public bool? Leido { get; set; }
        public DateTime? FechaRegistro { get; set; }
    }
}
