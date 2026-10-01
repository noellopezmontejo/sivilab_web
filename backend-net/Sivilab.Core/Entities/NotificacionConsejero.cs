using System;

namespace Sivilab.Core.Entities
{
    public class NotificacionConsejero
    {
        public int Id { get; set; }
        public int CveUser { get; set; }
        public string Mensaje { get; set; } = string.Empty;
        public DateTime Fecha { get; set; }
        public bool Leida { get; set; }
        public string? Enlace { get; set; }
    }
}
