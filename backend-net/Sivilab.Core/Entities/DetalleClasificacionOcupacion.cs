using System;

namespace Sivilab.Core.Entities
{
    public class DetalleClasificacionOcupacion
    {
        public int CveDetalleClasificacion { get; set; }
        public int CveClasificacion { get; set; }
        public string? Descripcion { get; set; }
    }
}
