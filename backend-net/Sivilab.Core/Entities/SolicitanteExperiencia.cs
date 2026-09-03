using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    [Table("SolicitantesExperiencias")]
    public class SolicitanteExperiencia
    {
        [Key]
        public int Id { get; set; }
        
        public int CveSolicitante { get; set; }
        
        public int? CveSolicitud { get; set; }
        
        public string PuestoAnterior { get; set; } = string.Empty;
        
        public string? Empresa { get; set; }
        
        // Combo de Experiencia Laboral: 1=Sin exp, 2=6m-1a, 3=1a-2a, 4=3a-5a, 5=>5a
        public int CveExperiencia { get; set; } = 1;
        
        public string? ConocimientosYFunciones { get; set; }
        
        public string? Periodo { get; set; }
        
        public bool EsActivoEnSolicitud { get; set; } = false;
        
        public DateTime FechaRegistro { get; set; } = DateTime.Now;
    }
}
