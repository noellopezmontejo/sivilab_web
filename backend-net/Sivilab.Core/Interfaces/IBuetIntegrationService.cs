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
        BuetConfigInfoDto ObtenerConfigInfo();
        bool ValidarServiceToken(string? token);
    }
}
