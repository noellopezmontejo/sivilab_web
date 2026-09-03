using System;

namespace Sivilab.Core.Entities
{
    public class VacanteModalidad
    {
        public int Id { get; set; }
        public int IdVacante { get; set; }
        public string Modalidad { get; set; } = null!;

        // Navigation
        public virtual Vacante? Vacante { get; set; }
    }
}
