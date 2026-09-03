using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("SolicitantePrimeraInfancia")]
    public class SolicitantePrimeraInfancia
    {
        [Key]
        public int CvePrimeraInfancia { get; set; }
        public int CveSolicitante { get; set; }
        public int? CveGenero { get; set; }
        public int? CveEscolaridad { get; set; }
        public DateTime? FechaNacimiento { get; set; }
    }
}
