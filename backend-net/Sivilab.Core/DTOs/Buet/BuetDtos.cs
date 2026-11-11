using System.Collections.Generic;
using System.Text.Json;

namespace Sivilab.Core.DTOs.Buet
{
    public class BuetSyncResultDto
    {
        public bool Exitoso { get; set; }
        public string Mensaje { get; set; } = string.Empty;
        public int TotalDescargados => EmpresasProcesadas + VacantesProcesadas + SolicitantesProcesados;
        public int EmpresasProcesadas { get; set; }
        public int VacantesProcesadas { get; set; }
        public int SolicitantesProcesados { get; set; }
        public List<string> Detalles { get; set; } = new();
    }

    public class BuetEmpresaItemDto
    {
        public int IdBue { get; set; }
        public string? RFC { get; set; }
        public string? RazonSocial { get; set; }
        public JsonElement? Payload { get; set; }
        public string? RawJson { get; set; }
    }

    public class BuetVacanteItemDto
    {
        public int IdBue { get; set; }
        public string? Titulo { get; set; }
        public int? IdEmpresaSivilab { get; set; }
        public JsonElement? Payload { get; set; }
        public string? RawJson { get; set; }
    }

    public class BuetSolicitanteItemDto
    {
        public int IdBue { get; set; }
        public string? CURP { get; set; }
        public string? NombreCompleto { get; set; }
        public JsonElement? Payload { get; set; }
        public string? RawJson { get; set; }
    }

    public class BuetSyncPayloadDto
    {
        public List<BuetEmpresaItemDto>? Empresas { get; set; }
        public List<BuetVacanteItemDto>? Vacantes { get; set; }
        public List<BuetSolicitanteItemDto>? Solicitantes { get; set; }
    }

    public class BuetConfigInfoDto
    {
        public string BaseUrl { get; set; } = string.Empty;
        public bool HasServiceToken { get; set; }
        public string SyncEndpoint { get; set; } = string.Empty;
        public string Source { get; set; } = string.Empty;
    }

    public class UpdateBuetEstatusRequest
    {
        public string Estatus { get; set; } = null!;
    }

    public class BuetPendienteItemDto
    {
        public int Id { get; set; }
        public int IdBue { get; set; }
        public string Referencia { get; set; } = null!;
        public string JsonData { get; set; } = null!;
        public string Estatus { get; set; } = null!;
    }
}
