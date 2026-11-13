using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("Solicitudes")]
    public class Solicitud
    {
        [Key]
        public int CveSolicitud { get; set; }
        
        public int CveSolicitante { get; set; }
        
        public DateTime? FechaSolicitud { get; set; }
        public DateTime? FechaRegistro { get; set; }
        
        public string? PuestoSol { get; set; }
        public string? ConocimientoyHabilidades { get; set; }
        
        public decimal? Salario { get; set; }
        
        public short? Viajar { get; set; }
        public short? Radicar { get; set; }
        public int? CveTipoEmp { get; set; }
        public int? CveTurno { get; set; }
        public int? CveExperiencia { get; set; }
        [NotMapped]
        public int? CveClasificacionOcupacion { get; set; }
        public decimal? CveOcupacion { get; set; }
        
        [NotMapped]
        public string? OcupacionDesc { get; set; }
        
        [NotMapped]
        public bool PublicarBUE { get; set; }
        
        public DateTime? FechaDisponible { get; set; }
        
        public int? Estatus { get; set; }
        
        public string? user_name { get; set; }
        
        public DateTime? FechaCierre { get; set; }
        public string? NotasCierre { get; set; }
    }
}
