using System;

namespace Sivilab.Core.Entities
{
    public class KpiDashboard
    {
        public int Id { get; set; }
        public DateTime? FechaCalculo { get; set; }
        public int? TotalBuscadores { get; set; }
        public int? TotalVacantes { get; set; }
        public int? TotalColocados { get; set; }
        public decimal? TasaColocacion { get; set; }
    }
}
