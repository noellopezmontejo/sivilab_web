using System;

namespace Sivilab.Core.DTOs.AtencionCiudadana
{
    public class MemorandumListadoDto
    {
        public int IdMemorandum { get; set; }
        public string NumeroMemorandumApertura { get; set; } = null!;
        public string? NumeroMemorandumCierre { get; set; }
        public DateTime FechaApertura { get; set; }
        public string DescripcionBreve { get; set; } = null!;
        public string EmisorApertura { get; set; } = null!;
        public int NumeroPersonasSeguimiento { get; set; }
        public string Estado { get; set; } = null!;
        public DateTime FechaCreacion { get; set; }
    }
}
