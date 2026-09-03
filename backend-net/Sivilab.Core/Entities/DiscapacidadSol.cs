using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("DiscapacidadSol")]
    public class DiscapacidadSol
    {
        [Key]
        public int CveDiscapacidadSol { get; set; }
        public int CveDiscapacidad { get; set; }
        public int CveSolicitante { get; set; }
    }
}
