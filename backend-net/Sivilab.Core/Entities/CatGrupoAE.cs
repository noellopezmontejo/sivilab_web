using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("CatGrupoAE")]
    public class CatGrupoAE
    {
        [Key]
        public int CveGrupoAE { get; set; }
        public int? CveTipoAE { get; set; }
        public string Descripcion { get; set; } = string.Empty;
    }
}
