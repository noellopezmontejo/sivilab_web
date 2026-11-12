using System.Threading.Tasks;
using Sivilab.Core.DTOs.Buet;
using Sivilab.Core.Entities;
using Sivilab.Core.Services;

namespace Sivilab.Core.Interfaces
{
    public interface IBuetIntegrationService : IBueIntegrationService
    {
        Task<BuetSyncResultDto> DescargarDatosPendientesAsync();
        Task<int> RecibirEmpresaDirectaAsync(int idBue, string? rfc, string? razonSocial, string rawJson);
        Task<int> RecibirVacanteDirectaAsync(int idBue, string? titulo, int? idEmpresaSivilab, string rawJson);
        Task<int> RecibirSolicitanteDirectaAsync(int idBue, string? curp, string? nombreCompleto, string rawJson);
        Task<BuetConfigInfoDto> ObtenerConfigInfoAsync();
        BuetConfigInfoDto ObtenerConfigInfo();
        bool ValidarServiceToken(string? token);
        Task<List<BuetSecurityTokenDto>> ObtenerTokensAsync();
        Task<BuetSecurityTokenDto> GenerarNuevoTokenAsync(string nombre, bool establecerComoActivo, string creadoPor);
        Task<BuetSecurityTokenDto> GuardarTokenAsync(GuardarTokenRequest request, string creadoPor);
        Task<bool> ActivarTokenAsync(string id);
        Task<bool> EliminarTokenAsync(string id);
        Task<bool> ActualizarConfiguracionAsync(GuardarBuetConfigRequest request);
        Task<BuetAutoSyncStatusDto> ObtenerEstadoAutoSyncAsync();
        Task<bool> ConfigurarAutoSyncAsync(bool habilitado, int intervaloMinutos);
        Task<BuetSyncResultDto> EnviarPullPendienteAlMicroservicioAsync();
        Task<BuetSyncResultDto> EjecutarCicloCompletoSyncAsync();
    }
}
