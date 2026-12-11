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
        Task<BuetEnvioResultadoDto> EnviarEmpresaDirectaAlMicroservicioAsync(int cveEmpresa);
        Task<BuetEnvioResultadoDto> EnviarVacanteDirectaAlMicroservicioAsync(int cveVacante);
        Task<BuetEnvioResultadoDto> EnviarCandidatoDirectoAlMicroservicioAsync(int cveSolicitante);
        Task<BuetEnvioResultadoDto> EnviarEstadoPostulacionAlMicroservicioAsync(int cveEnvio, string? estatusOverride = null, string? motivoRechazo = null);
        Task<List<BuetEventoEnviadoItemDto>> ObtenerEventosEnviadosAsync(int top = 100);
        Task<bool> LimpiarEventosEnviadosAsync();
        Task<bool> EliminarEventoEnviadoAsync(long id);
        Task<bool> EliminarBackupAsync(long idBackup);
        Task<int> EliminarBackupsLoteAsync(List<long> idsBackup);
        Task<BuetSyncResultDto> EjecutarCicloCompletoSyncAsync();
        Task<int> RegistrarSolicitanteEnBuzonAsync(Solicitante solicitante);
        Task<int> RegistrarEmpresaEnBuzonAsync(CatEmpresa empresa);
        Task<int> RegistrarVacanteEnBuzonAsync(Vacante vacante);
        Task<int> RegistrarSolicitanteEnBuzonAsync(Solicitante solicitante, string? validadoPor);
        Task<int> RegistrarEmpresaEnBuzonAsync(CatEmpresa empresa, string? validadoPor);
        Task<int> RegistrarVacanteEnBuzonAsync(Vacante vacante, string? validadoPor);
        Task<BuetConnectionTestResultDto> ProbarConexionMicroservicioAsync();

        // Backup automático y Auditoría
        Task<List<BuetBackupItemDto>> ObtenerBackupsAsync(string? tipoEntidad = null, int top = 50);
        Task<BuetBackupItemDto?> CrearBackupManualAsync(string motivo, string usuario);
        Task<bool> RestaurarDesdeBackupAsync(long idBackup);

        // Reintentos y Prevención de Datos Atorados / Aislados
        Task<List<BuetAtoradoItemDto>> ObtenerDatosAtoradosAsync();
        Task<int> ReintentarTodosAtoradosAsync();
        Task<bool> RegistrarFalloYReintentoAsync(string tipoEntidad, int id, string error);

        // Salud Global del Motor y Notificaciones Multicanal
        Task<BuetSaludEstadisticasDto> ObtenerEstadisticasSaludAsync();
        Task NotificarAdministradoresAsync(string mensaje, string enlace = "/buzon-buet", int? cveUser = null);
        Task NotificarOperadoresPorUbicacionAsync(string tipoEntidad, string referencia, string? titulo, string? codigoPostal, int? cveMunicipio, string enlace = "/validacion?tab=entrantes_buet");

        // Incorporación a SIVILAB desde Buzón
        Task<object> IncorporarEmpresaAsync(int idBuzon, string usuario);
        Task<object> IncorporarVacanteAsync(int idBuzon, string usuario);
        Task<object> IncorporarSolicitanteAsync(int idBuzon, string usuario);
        Task<object> IncorporarPostulacionAsync(int idBuzon, string usuario);
        Task<(bool Incorporado, int? CveEnvio, string? MotivoPendiente)> IntentarIncorporarPostulacionAutomaticaAsync(int idBuzon, string? idPostulacionBuet, string? vacanteIdBuet, string? candidatoIdBuet, string usuario = "BUET_AUTO");
        Task<bool> DescartarRegistroBuzonAsync(string tipo, int idBuzon, string usuario);
        Task<SivilabValidacionResponseDto> EmitirRespuestaValidacionAsync(string tipo, int idBuzon, string estadoValidacion, string? entidadIdSivilab = null, string? motivoRechazo = null);
        Task<SivilabValidacionResponseDto> ProcesarRespuestaValidacionAsync(string correlationId, string tipoEntidad, string? entidadIdBuet, string? entidadIdSivilab, string estadoValidacion, string? motivoRechazo, string rawJson);
        Task<List<BuetPendienteItemDto>> ObtenerTodosPendientesAsync(bool incluirTodosEstatus = false);
    }
}

