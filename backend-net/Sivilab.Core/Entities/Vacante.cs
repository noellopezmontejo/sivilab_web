using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    public class Vacante
    {
        public int CveVacante { get; set; }
        public bool PublicarBUE { get; set; }
        public string? NoVacante { get; set; }
        public decimal? CveOcupacion { get; set; }
        public string? PuestoOfrecido { get; set; }
        public DateTime? Fecha { get; set; }
        public DateTime? Fecha_dt { get; set; } // Calculated column
        public decimal? Salario { get; set; }
        public int? CveEscolaridadMin { get; set; }
        public int? CveEscolaridadMax { get; set; }
        public int? NoPlazas { get; set; }
        [NotMapped]
        public int? MaxPostulaciones { get; set; }
        public int? CveEstado { get; set; }
        public int? CveMunicipio { get; set; }
        public int? CveLocalidad { get; set; }
        public int? CveUnOpertiva { get; set; }
        public string? Habilidades { get; set; }
        public string? Competencias { get; set; }
        public string? DiasLaboralesTipo { get; set; }
        public string? AclaracionesHorario { get; set; }
        public int? Estatus { get; set; }
        public int? CveEmpresa { get; set; }
        public DateTime? FechaCancelacion { get; set; }
        public string? UsuarioCancelacion { get; set; }
        public string? MotivoCancelacion { get; set; }

        // New properties
        public string? FolioSIISNE { get; set; }
        public int? TipoVacante { get; set; }
        public int? CveTurno { get; set; }
        public int? CveOrigenVac { get; set; }
        public int? CveExperiencia { get; set; }
        public int? CveSexo { get; set; }
        public int? CveEdoCivil { get; set; }
        public int? CveLicenciaManejo { get; set; }
        public int? CveCartilla { get; set; }
        public int? Edad1 { get; set; }
        public int? Edad2 { get; set; }
        public short? PrestacionesLey { get; set; }
        public short? Capacitacion { get; set; }
        public short? Planta { get; set; }
        public short? Promocion { get; set; }
        public string? OtrasPrest { get; set; }
        public string? ResumenOferta { get; set; }
        public string? DocumentoAcredita { get; set; }
        public string? Actividades { get; set; }
        public string? Observaciones { get; set; }
        public string? PSServicio { get; set; }
        public string? PuestoPSS { get; set; }
        public string? Entrevistador { get; set; }
        public string? PuestoEntr { get; set; }
        public string? HorarioEntr { get; set; }
        public string? DiaEntr { get; set; }
        public string? DirUbicacion { get; set; }
        public string? TelUbicacion { get; set; }
        public string? CorreoEUbicacion { get; set; }
        public short? CveInfoSEE { get; set; }
        public DateTime? Vigencia { get; set; }
        public int? CPUbicacion { get; set; }
        public string? ObservacionDiscapacidad { get; set; }
        public short? CapDiferentes { get; set; }

        // Navigation properties
        public virtual CatEmpresa? Empresa { get; set; }
        public virtual ICollection<VacanteModalidad> VacanteModalidades { get; set; } = new List<VacanteModalidad>();
        public virtual ICollection<MatchingScore> MatchingScores { get; set; } = new List<MatchingScore>();
        public virtual ICollection<EnvioSeguimiento> EnvioSeguimientos { get; set; } = new List<EnvioSeguimiento>();
        public virtual ICollection<DiscapacidadVac> Discapacidades { get; set; } = new List<DiscapacidadVac>();
        public virtual ICollection<IdiomaVac> IdiomasVacante { get; set; } = new List<IdiomaVac>();
    }
}
