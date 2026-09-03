using System;

namespace Sivilab.Core.Entities
{
    public class SeguimientoPostColocacion
    {
        public int Id { get; set; }
        public int IdColocacion { get; set; }
        public DateTime FechaSeguimiento { get; set; }
        public string EstatusLaboral { get; set; } = null!;
        public string? Comentarios { get; set; }
        public int? IdConsejero { get; set; }

        // Navigation
        public virtual ColocacionDetalle? ColocacionDetalle { get; set; }
        public virtual User? Consejero { get; set; }
    }
}
