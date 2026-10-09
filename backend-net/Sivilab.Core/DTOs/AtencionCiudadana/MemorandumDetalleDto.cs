using System;
using System.Collections.Generic;

namespace Sivilab.Core.DTOs.AtencionCiudadana
{
    public class MemorandumDetalleDto
    {
        public int IdMemorandum { get; set; }
        public string Estado { get; set; } = null!;
        public string DescripcionBreve { get; set; } = null!;
        public int NumeroPersonasSeguimiento { get; set; }
        
        public string NumeroMemorandumApertura { get; set; } = null!;
        public DateTime FechaApertura { get; set; }
        public string EmisorAperturaNombre { get; set; } = null!;
        public string EmisorAperturaPuesto { get; set; } = null!;
        public string EmisorAperturaArea { get; set; } = null!;
        
        public string? NumeroMemorandumCierre { get; set; }
        public DateTime? FechaEmisionCierre { get; set; }
        public string? LugarEmision { get; set; }
        public string? EmisorCierreNombre { get; set; }
        public string? EmisorCierrePuesto { get; set; }
        public string? EmisorCierreArea { get; set; }
        
        public string? DestinatarioNombre { get; set; }
        public string? DestinatarioPuesto { get; set; }
        public string? CuerpoDocumento { get; set; }

        public List<MemorandumElementoDto> Elementos { get; set; } = new();
    }

    public class MemorandumElementoDto
    {
        public int IdMemorandumElemento { get; set; }
        public int IdPersona { get; set; }
        public string TipoElemento { get; set; } = null!;
        public string? HistorialSeguimiento { get; set; }
        public DateTime FechaVinculacion { get; set; }
        public string? Municipio { get; set; }
        public string? NombrePersona { get; set; }
    }
}
