using System;

namespace Sivilab.Core.Entities
{
    public class MatchingScore
    {
        public int Id { get; set; }
        public int IdSolicitud { get; set; }
        public int IdVacante { get; set; }
        public decimal ScorePuesto { get; set; }       // Max 20%
        public decimal ScoreOcupacion { get; set; }    // Max 20%
        public decimal ScoreExperiencia { get; set; }  // Max 10%
        public decimal ScoreActividades { get; set; }  // Max 10%
        public decimal ScoreCompetencias { get; set; } // Max 30%
        public decimal ScoreEscolaridad { get; set; }  // Max 10%
        public decimal ScoreTotal { get; set; }        // Max 100%
        public DateTime? FechaCalculo { get; set; }

        // Navigation
        public virtual Solicitante? Solicitante { get; set; }
        public virtual Vacante? Vacante { get; set; }
    }
}
