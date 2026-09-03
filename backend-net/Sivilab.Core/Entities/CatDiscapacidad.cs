using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("CatDiscapacidad")]
    public class CatDiscapacidad
    {
        [Key]
        public int CveDiscapacidad { get; set; }
        public string Descripcion { get; set; } = string.Empty;
    }
}
