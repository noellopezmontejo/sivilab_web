using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("c_Pais")]
    public class c_Pais
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)]
        public int Id { get; set; }

        [Column("c_Pais")]
        public string? c_PaisVal { get; set; }

        public string? Descripcion { get; set; }
    }
}
