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
        public string ActiveTokenMasked { get; set; } = string.Empty;
        public string ActiveToken { get; set; } = string.Empty;
        public string SyncEndpoint { get; set; } = string.Empty;
        public string Source { get; set; } = string.Empty;
        public List<BuetSecurityTokenDto> Tokens { get; set; } = new();
        public BuetAutoSyncStatusDto AutoSync { get; set; } = new();
    }

    public class BuetAutoSyncStatusDto
    {
        public bool AutoSyncHabilitado { get; set; } = true;
        public int IntervaloMinutos { get; set; } = 3;
        public DateTime? UltimaEjecucion { get; set; }
        public DateTime? ProximaEjecucion { get; set; }
        public string UltimoResultado { get; set; } = "En espera del primer ciclo automático";
        public bool UltimaEjecucionExitosa { get; set; } = true;
        public int TotalCiclosCompletados { get; set; }
        public string EstadoConexion { get; set; } = "En espera";
    }

    public class BuetSecurityTokenDto
    {
        public string Id { get; set; } = Guid.NewGuid().ToString("N");
        public string Nombre { get; set; } = string.Empty;
        public string Token { get; set; } = string.Empty;
        public string Prefijo { get; set; } = string.Empty;
        public DateTime FechaCreacion { get; set; } = DateTime.Now;
        public bool Activo { get; set; } = true;
        public string CreadoPor { get; set; } = "Administrador";
        public DateTime? UltimoUso { get; set; }
    }

    public class GenerarTokenRequest
    {
        public string? Nombre { get; set; }
        public bool EstablecerComoActivo { get; set; } = false;
    }

    public class GuardarTokenRequest
    {
        public string? Id { get; set; }
        public string? Nombre { get; set; }
        public string? Token { get; set; }
        public bool Activo { get; set; } = true;
        public bool EstablecerComoActivo { get; set; } = true;
    }

    public class GuardarBuetConfigRequest
    {
        public string? BaseUrl { get; set; }
        public string? ActiveToken { get; set; }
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
