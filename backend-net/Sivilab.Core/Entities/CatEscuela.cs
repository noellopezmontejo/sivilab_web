using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("CatEscuela")]
    public class CatEscuela
    {
        [Key]
        public int CveEscuela { get; set; }
        public int? CveEscolaridad { get; set; }
        public string? Descripcion { get; set; }
        public string? Abreviatura { get; set; }
    }
}
