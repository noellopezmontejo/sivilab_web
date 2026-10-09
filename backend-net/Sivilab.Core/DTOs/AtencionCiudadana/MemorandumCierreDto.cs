using System;

namespace Sivilab.Core.DTOs.AtencionCiudadana
{
    public class MemorandumCierreDto
    {
        public int IdMemorandum { get; set; }
        public string NumeroMemorandumCierre { get; set; } = null!;
        public DateTime FechaEmisionCierre { get; set; }
        public string LugarEmision { get; set; } = null!;
        public int IdEmisorCierre { get; set; }
        public string EmisorCierrePuesto { get; set; } = null!;
        public string EmisorCierreArea { get; set; } = null!;
        public int IdDestinatario { get; set; }
        public string CuerpoDocumento { get; set; } = null!;
    }
}
