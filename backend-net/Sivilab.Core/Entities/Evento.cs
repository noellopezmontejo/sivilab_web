using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("Eventos")]
    public class Evento
    {
        [Key]
        public int CveEvento { get; set; }
        public Guid? CveGUID { get; set; }
        public string? Descripcion { get; set; }
        public DateTime? FechaRegistro { get; set; }
        public DateTime? FechaEvento { get; set; }
        public int? CveUnOperativa { get; set; }
        public int? CveTipoEvento { get; set; }
        public int? CveResponsable { get; set; }
        public int? CveEscuela { get; set; }
        public string? Observaciones { get; set; }
        public int? CveUser { get; set; }
        public int? CveUserUltimaModificacion { get; set; }
        public int? NoEmpresa { get; set; }
        public int? NoOfertas { get; set; }
        public int? NoPlazas { get; set; }
        public int? AtendidosH { get; set; }
        public int? AtendidosM { get; set; }
        public int? ColocadosM { get; set; }
        public int? ColocadosH { get; set; }
        public int? VinculadosH { get; set; }
        public int? VinculadosM { get; set; }
        public int? CveEstatus { get; set; }
        public bool Vigente { get; set; }
        [NotMapped]
        public string? ImagenUrl { get; set; }
    }
}
