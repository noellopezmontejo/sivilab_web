using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace Sivilab.Core.Entities
{
    public class CatEmpresa
    {
        public int CveEmpresa { get; set; }
        public bool PublicarBUE { get; set; }
        [NotMapped]
        public string? CertificacionTipo { get; set; }
        public string? Nombre { get; set; }
        public string? RFC { get; set; }
        public string? Email { get; set; }
        public string? Telefono { get; set; }
        public decimal? CveEstados { get; set; }
        public decimal? CveMunicipios { get; set; }
        public decimal? CveLocalidad { get; set; }
        public string? Direccion { get; set; }
        public string? NumExterior { get; set; }
        public string? CodigoPostal { get; set; }
        public int? CveActividad { get; set; }
        public short? CveNoTrab { get; set; }
        public string? PSServicio { get; set; }
        public string? PuestoPSS { get; set; }
        public string? Entrevistador { get; set; }
        public string? PuestoEntr { get; set; }
        public string? HorarioEntr { get; set; }
        public string? DiaEntr { get; set; }
        public string? FolioSIISNE { get; set; }
        public string? Password { get; set; }
        public string? NoEmpresa { get; set; }

        // Navigation properties
        public virtual ICollection<Vacante> Vacantes { get; set; } = new List<Vacante>();
    }
}
