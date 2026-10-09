using System;

namespace Sivilab.Core.DTOs.AtencionCiudadana
{
    public class MemorandumAperturaDto
    {
        public string NumeroMemorandumApertura { get; set; } = null!;
        public DateTime FechaApertura { get; set; }
        public string DescripcionBreve { get; set; } = null!;
        public int IdEmisorApertura { get; set; }
        public string EmisorAperturaPuesto { get; set; } = null!;
        public string EmisorAperturaArea { get; set; } = null!;
        public int NumeroPersonasSeguimiento { get; set; }
    }
}
