using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("CatEscyCarr")]
    public class CatEscyCarr
    {
        [Key]
        public int CveEscyCarr { get; set; }
        public int? CveEscuela { get; set; }
        public int? CveCarrera { get; set; }
    }
}
