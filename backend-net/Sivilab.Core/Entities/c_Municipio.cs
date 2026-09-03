using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("c_Municipio")]
    public class c_Municipio
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)]
        public int Id { get; set; }

        [Column("c_Municipio")]
        public string? c_MunicipioVal { get; set; }

        [Column("c_Estado")]
        public string? c_EstadoVal { get; set; }

        public string? Descripcion { get; set; }
    }
}
