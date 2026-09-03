using System;

namespace Sivilab.Core.Entities
{
    public class DiccionarioOcupacion
    {
        public int Id { get; set; }
        
        /// <summary>
        /// Llave foránea a CatOcupacion (decimal, porque así está definida CveOcupacion en CatOcupacion)
        /// </summary>
        public decimal CveOcupacion { get; set; }
        
        /// <summary>
        /// Ej. "Cajero / Cajera, Maestro / Maestra"
        /// </summary>
        public string? PuestosInclusivos { get; set; }
        
        /// <summary>
        /// Ej. "Personal de limpieza, Personal docente"
        /// </summary>
        public string? DenominacionesNeutras { get; set; }
        
        /// <summary>
        /// Descripción estandarizada para llenar el campo Actividades de la vacante
        /// </summary>
        public string? DescripcionActividades { get; set; }

        public virtual CatOcupacion? Ocupacion { get; set; }
    }
}
