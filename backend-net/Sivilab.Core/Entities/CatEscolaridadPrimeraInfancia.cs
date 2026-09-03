using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("CatEscolaridadPrimeraInfancia")]
    public class CatEscolaridadPrimeraInfancia
    {
        [Key]
        public int CveEscolaridad { get; set; }
        public string Descripcion { get; set; } = string.Empty;
    }
}
