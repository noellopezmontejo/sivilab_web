using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("c_Colonia")]
    public class c_Colonia
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)]
        public int Id { get; set; }

        [Column("c_Colonia")]
        public string? c_ColoniaVal { get; set; }

        [Column("c_CodigoPostal")]
        public string? c_CodigoPostalVal { get; set; }

        public string? Nombre { get; set; }
    }
}
