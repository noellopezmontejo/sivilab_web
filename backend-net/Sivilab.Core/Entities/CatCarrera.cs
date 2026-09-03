using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("CatCarreras")]
    public class CatCarrera
    {
        [Key]
        public int CveCarrera { get; set; }
        public string? Descripcion { get; set; }
        public short? Nivel { get; set; }
    }
}
