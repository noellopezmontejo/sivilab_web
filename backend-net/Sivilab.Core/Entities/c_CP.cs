using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("c_CP")]
    public class c_CP
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)]
        public int Id { get; set; }

        [Column("c_CP")]
        public string? c_CPVal { get; set; }

        [Column("c_Estado")]
        public string? c_EstadoVal { get; set; }

        [Column("c_Municipio")]
        public string? c_MunicipioVal { get; set; }

        [Column("c_Localidad")]
        public string? c_LocalidadVal { get; set; }
    }
}
