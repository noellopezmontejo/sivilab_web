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
        public string TipoEntidad { get; set; } = "EMPRESA";
        public string Referencia { get; set; } = null!;
        public string JsonData { get; set; } = null!;
        public string Estatus { get; set; } = null!;
        public DateTime? FechaRecepcion { get; set; }
        public int Reintentos { get; set; }
        public int MaxReintentos { get; set; } = 5;
        public string? UltimoError { get; set; }
        public DateTime? ProximoReintento { get; set; }
        public string? HashIntegridad { get; set; }
        public string? OfertaNombre { get; set; }
        public string? EmpresaNombre { get; set; }
        public string? CandidatoNombre { get; set; }
        public bool? OfertaExiste { get; set; }
        public bool? CandidatoExiste { get; set; }
    }

    public class BuetBackupItemDto
    {
        public long IdBackup { get; set; }
        public string TipoEntidad { get; set; } = string.Empty;
        public int? IdOrigen { get; set; }
        public int? IdBue { get; set; }
        public int? IdSivilab { get; set; }
        public string Direccion { get; set; } = string.Empty;
        public string PayloadJson { get; set; } = string.Empty;
        public string HashSha256 { get; set; } = string.Empty;
        public string EstatusSync { get; set; } = "Respaldado";
        public string? Motivo { get; set; }
        public DateTime FechaRegistro { get; set; } = DateTime.Now;
        public string? DetalleTecnico { get; set; }
    }

    public class BuetAtoradoItemDto
    {
        public string TipoEntidad { get; set; } = string.Empty;
        public int Id { get; set; }
        public int IdBue { get; set; }
        public string Referencia { get; set; } = string.Empty;
        public string Estatus { get; set; } = "Atorado";
        public int Reintentos { get; set; }
        public int MaxReintentos { get; set; } = 5;
        public string? UltimoError { get; set; }
        public DateTime? FechaUltimoIntento { get; set; }
        public DateTime? ProximoReintento { get; set; }
        public DateTime? FechaRecepcion { get; set; }
        public string JsonData { get; set; } = string.Empty;
    }

    public class BuetSaludEstadisticasDto
    {
        public int TotalPendientes { get; set; }
        public int EmpresasPendientes { get; set; }
        public int VacantesPendientes { get; set; }
        public int SolicitantesPendientes { get; set; }
        public int TotalAtorados { get; set; }
        public int EmpresasAtoradas { get; set; }
        public int VacantesAtoradas { get; set; }
        public int SolicitantesAtoradas { get; set; }
        public int TotalBackups { get; set; }
        public string EstadoSalud { get; set; } = "OPTIMO";
        public int ReintentosActivos { get; set; }
        public string? UltimaFalla { get; set; }
        public DateTime FechaConsulta { get; set; } = DateTime.Now;
    }

    public class CrearBackupManualRequest
    {
        public string? Motivo { get; set; }
    }

    public class ReintentarAtoradosRequest
    {
        public string? TipoEntidad { get; set; }
        public int? Id { get; set; }
    }

    public class BuetConnectionTestResultDto
    {
        public bool Exitoso { get; set; }
        public string UrlProbada { get; set; } = string.Empty;
        public int CodigoHttp { get; set; }
        public string Mensaje { get; set; } = string.Empty;
        public string? RespuestaRaw { get; set; }
        public long LatenciaMs { get; set; }
        public DateTime FechaPrueba { get; set; } = DateTime.Now;
    }

    public class BuetEnvioResultadoDto
    {
        public bool Exitoso { get; set; }
        public int StatusCode { get; set; }
        public string Mensaje { get; set; } = string.Empty;
        public string? RemoteId { get; set; }
        public string? CorrelationId { get; set; }
        public string? PayloadEnviado { get; set; }
        public string? RespuestaServidor { get; set; }
    }

    public class BuetEventoEnviadoItemDto
    {
        public long Id { get; set; }
        public string TipoEntidad { get; set; } = "EMPRESA";
        public int? IdSivilab { get; set; }
        public string Nombre { get; set; } = string.Empty;
        public string? Rfc { get; set; }
        public DateTime FechaEnvio { get; set; }
        public string Estatus { get; set; } = "Entregado a Microservicio BUET";
        public int StatusCode { get; set; } = 201;
        public string? RemoteId { get; set; }
        public string? CorrelationId { get; set; }
        public string? DetalleTecnico { get; set; }
        public string PayloadJson { get; set; } = string.Empty;
        public string? ValidadoPor { get; set; }
    }
}

