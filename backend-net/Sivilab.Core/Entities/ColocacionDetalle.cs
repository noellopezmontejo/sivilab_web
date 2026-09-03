using System;

namespace Sivilab.Core.Entities
{
    public class ColocacionDetalle
    {
        public int Id { get; set; }
        public int IdEnvio { get; set; }
        public DateTime FechaColocacion { get; set; }
        public int? IdPuesto { get; set; }
        public decimal? SalarioReal { get; set; }
        public string? Observaciones { get; set; }

        // Navigation
        public virtual EnvioSeguimiento? EnvioSeguimiento { get; set; }
    }
}
