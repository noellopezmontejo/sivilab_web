using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("c_Estado")]
    public class c_Estado
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)]
        public int Id { get; set; }

        [Column("c_Estado")]
        public string? c_EstadoVal { get; set; }

        [Column("c_Pais")]
        public string? c_PaisVal { get; set; }

        public string? Descripcion { get; set; }
    }
}
