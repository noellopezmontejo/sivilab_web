using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("CatTipoAE")]
    public class CatTipoAE
    {
        [Key]
        public int CveTipoAE { get; set; }
        public string Descripcion { get; set; } = string.Empty;
    }
}
