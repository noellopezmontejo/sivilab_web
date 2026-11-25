using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    public class Solicitante
    {
        public int CveSolicitante { get; set; }
        public bool PublicarBUE { get; set; }
        public string? Folio { get; set; }
        public string? Id_Sol { get; set; }
        public DateTime? Fecha_Alta { get; set; }

        [NotMapped]
        public DateTime? Fecha_Alta_dt { get; set; } // Column calculated in parallel
        public DateTime? Fecha_UltimaVisita { get; set; }
        public string? CveOcupacion { get; set; }
        public string? Rfc { get; set; }
        public string? Curp { get; set; }
        public string? Nombre { get; set; }
        public string? Paterno { get; set; }
        public string? Materno { get; set; }
        public string? Telefono { get; set; }
        public string? Email { get; set; }
        public decimal? CveEscolaridad { get; set; }
        public float? Ingresomensual { get; set; }
        public decimal? CveEstado { get; set; }
        public decimal? CveMunicipio { get; set; }
        public decimal? CveLocalidad { get; set; }
        public string? Habilidades { get; set; }
        public string? Estatus { get; set; }

        // Nuevos campos del perfil extendido
        public string? NoCandidato { get; set; }
        public string? FolioSiisne { get; set; }
        public DateTime? Fechanac { get; set; }
        public decimal? Edad { get; set; }
        public string? NSS { get; set; }
        public string? ObservacionDiscapacidad { get; set; }
        public decimal? CveSexo { get; set; }
        public decimal? CveEdoCivil { get; set; }
        public decimal? CveNacionalidad { get; set; }
        public int? CvePaisOrigen { get; set; }
        public int? CveSituacionMigratoria { get; set; }
        public string? Direccion { get; set; }
        public string? Localizacion { get; set; }
        public decimal? Cp { get; set; }
        public int? CveLicenciaManejo { get; set; }
        public string? user_name { get; set; }

        // Estudios
        public decimal? CveEscuela { get; set; }
        public decimal? CveCarreras { get; set; }
        public short? Constancia { get; set; }
        public string? Otrosestudios { get; set; }

        // Socioeconomico
        public int? Dependientes { get; set; }
        public int? Mayores { get; set; }
        public int? Menores { get; set; }

        // Capacitacion y Medios
        public short? Capacitacion { get; set; }
        public short? Oficio { get; set; }
        public short? Recursos { get; set; }
        public short? Radio { get; set; }
        public short? Carteles { get; set; }
        public short? Periodico { get; set; }
        public short? TV { get; set; }
        public short? OtroMedio { get; set; }

        // Abriendo Espacios
        public int? CveTipoAE { get; set; }
        public int? CveGrupoAE { get; set; }

        // Perfilamiento
        public int? CvePerfilamiento { get; set; }
        public int? CveEstatusPerfilamiento { get; set; }

        // Navigation properties
        public virtual ICollection<SolicitudHabilidad> SolicitudHabilidades { get; set; } = new List<SolicitudHabilidad>();
        public virtual ICollection<SolicitudModalidad> SolicitudModalidades { get; set; } = new List<SolicitudModalidad>();
        public virtual ICollection<MatchingScore> MatchingScores { get; set; } = new List<MatchingScore>();
        public virtual ICollection<EnvioSeguimiento> EnvioSeguimientos { get; set; } = new List<EnvioSeguimiento>();
    }
}
