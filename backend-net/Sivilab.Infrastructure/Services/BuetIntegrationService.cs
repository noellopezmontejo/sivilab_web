using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Sivilab.Core.DTOs.Buet;
using Sivilab.Core.Entities;
using Sivilab.Core.Interfaces;
using Sivilab.Infrastructure.Data;

namespace Sivilab.Infrastructure.Services
{
    public class BuetIntegrationService : IBuetIntegrationService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _configuration;
        private readonly SivilabDbContext _context;
        private readonly IServiceScopeFactory _scopeFactory;

        private readonly string _defaultApiBaseUrl;
        private readonly string _defaultServiceToken;
        private readonly string _defaultInternalApiKey;
        private readonly string _syncEndpoint;
        private readonly string _defaultUrlSource;

        // Estado compartido en memoria del motor automático de sincronización
        private static readonly BuetAutoSyncStatusDto _autoSyncState = new()
        {
            AutoSyncHabilitado = true,
            IntervaloMinutos = 3,
            UltimoResultado = "Servicio automático inicializado. Esperando ciclo...",
            UltimaEjecucionExitosa = true,
            EstadoConexion = "En espera"
        };

        public BuetIntegrationService(
            HttpClient httpClient,
            IConfiguration configuration,
            SivilabDbContext context,
            IServiceScopeFactory scopeFactory)
        {
            _httpClient = httpClient;
            _configuration = configuration;
            _context = context;
            _scopeFactory = scopeFactory;

            // 1. Resolver URL Base por defecto (Variables de entorno / appsettings / Fallback)
            var envSivilabUrl = Environment.GetEnvironmentVariable("SIVILAB_API_BASE_URL");
            var envBuetUrl = Environment.GetEnvironmentVariable("BUET_API_BASE_URL");
            var configBuetUrl = _configuration["BuetIntegration:ApiBaseUrl"];
            var configBueUrl = _configuration["BueIntegration:ApiBaseUrl"];

            if (!string.IsNullOrWhiteSpace(envSivilabUrl))
            {
                _defaultApiBaseUrl = envSivilabUrl.TrimEnd('/');
                _defaultUrlSource = "ENV:SIVILAB_API_BASE_URL";
            }
            else if (!string.IsNullOrWhiteSpace(envBuetUrl))
            {
                _defaultApiBaseUrl = envBuetUrl.TrimEnd('/');
                _defaultUrlSource = "ENV:BUET_API_BASE_URL";
            }
            else if (!string.IsNullOrWhiteSpace(configBuetUrl))
            {
                _defaultApiBaseUrl = configBuetUrl.TrimEnd('/');
                _defaultUrlSource = "appsettings:BuetIntegration:ApiBaseUrl";
            }
            else if (!string.IsNullOrWhiteSpace(configBueUrl))
            {
                _defaultApiBaseUrl = configBueUrl.TrimEnd('/');
                _defaultUrlSource = "appsettings:BueIntegration:ApiBaseUrl";
            }
            else
            {
                _defaultApiBaseUrl = "https://api.interop.seyt.gob.mx";
                _defaultUrlSource = "DefaultFallback";
            }

            // 2. Token Servicio a Servicio por defecto
            var envServiceToken = Environment.GetEnvironmentVariable("BUET_SERVICE_TOKEN")
                               ?? Environment.GetEnvironmentVariable("SIVILAB_SERVICE_TOKEN");
            var configServiceToken = _configuration["BuetIntegration:ServiceToken"]
                                  ?? _configuration["BueIntegration:ApiKey"];

            _defaultServiceToken = !string.IsNullOrWhiteSpace(envServiceToken)
                ? envServiceToken
                : (!string.IsNullOrWhiteSpace(configServiceToken) ? configServiceToken : "buet-sivilab-s2s-token-2026-secret-key");

            var envInternalApiKey = Environment.GetEnvironmentVariable("INTERNAL_API_KEY")
                                 ?? Environment.GetEnvironmentVariable("BUET_INTERNAL_API_KEY");
            var configInternalApiKey = _configuration["BuetIntegration:InternalApiKey"];
            _defaultInternalApiKey = !string.IsNullOrWhiteSpace(envInternalApiKey)
                ? envInternalApiKey.Trim()
                : (!string.IsNullOrWhiteSpace(configInternalApiKey)
                    ? configInternalApiKey.Trim()
                    : "buet-sivilab-s2s-token-2026-secret-key");

            _syncEndpoint = _configuration["BuetIntegration:SyncEndpoint"] ?? "/sync/pendientes";

            _httpClient.Timeout = TimeSpan.FromSeconds(25);
        }

        private async Task ApplyMicroserviceAuthHeadersAsync(HttpRequestMessage req, string? serviceToken)
        {
            var dbInternalKey = await GetConfigValueAsync("BUET_INTERNAL_API_KEY");
            var internalKey = !string.IsNullOrWhiteSpace(dbInternalKey) ? dbInternalKey.Trim() : _defaultInternalApiKey;
            if (!string.IsNullOrEmpty(internalKey))
            {
                // OutboxController del Microservicio acepta UN solo header (X-Internal-Api-Key o Authorization: Bearer <SIVILAB_INTERNAL_API_KEY>).
                // No enviar SIVILAB_API_KEY en Authorization para evitar conflicto 401.
                req.Headers.TryAddWithoutValidation("X-Internal-Api-Key", internalKey);
            }
            else if (!string.IsNullOrEmpty(serviceToken))
            {
                req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", serviceToken);
            }
        }

        // ==========================================
        // PERSISTENCIA VÍA STORED PROCEDURES
        // ==========================================
        private string GetConnectionString()
        {
            var str = _configuration.GetConnectionString("DefaultConnection");
            if (string.IsNullOrWhiteSpace(str))
            {
                str = _context.Database.GetConnectionString();
            }
            return str ?? string.Empty;
        }

        private async Task<string?> GetConfigValueAsync(string clave)
        {
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Obtener";
                cmd.CommandType = CommandType.StoredProcedure;
                var p = cmd.CreateParameter();
                p.ParameterName = "@Clave";
                p.Value = clave;
                cmd.Parameters.Add(p);
                var res = await cmd.ExecuteScalarAsync();
                return res != null && res != DBNull.Value ? res.ToString() : null;
            }
            catch
            {
                return null;
            }
        }

        private async Task SetConfigValueAsync(string clave, string valor)
        {
            using var conn = new SqlConnection(GetConnectionString());
            await conn.OpenAsync();
            using var cmd = conn.CreateCommand();
            cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Actualizar";
            cmd.CommandType = CommandType.StoredProcedure;

            var pClave = cmd.CreateParameter();
            pClave.ParameterName = "@Clave";
            pClave.Value = clave;
            cmd.Parameters.Add(pClave);

            var pValor = cmd.CreateParameter();
            pValor.ParameterName = "@Valor";
            pValor.Value = valor ?? string.Empty;
            cmd.Parameters.Add(pValor);

            await cmd.ExecuteNonQueryAsync();
        }

        // ==========================================
        // BACKUP AUTOMÁTICO & AUDITORÍA INMUTABLE
        // ==========================================
        private static string CalcularSha256(string input)
        {
            if (string.IsNullOrEmpty(input)) return string.Empty;
            using var sha = SHA256.Create();
            var bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(input));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        private async Task<long> CrearBackupInternoAsync(
            string tipoEntidad,
            int? idOrigen,
            int? idBue,
            int? idSivilab,
            string direccion,
            string payloadJson,
            string motivo,
            string? detalleTecnico = null)
        {
            var hash = CalcularSha256(payloadJson);
            long idBackup = 0;

            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_CrearBackup";
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.Add(new SqlParameter("@TipoEntidad", tipoEntidad));
                cmd.Parameters.Add(new SqlParameter("@IdOrigen", (object?)idOrigen ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@IdBue", (object?)idBue ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@IdSivilab", (object?)idSivilab ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@Direccion", direccion));
                cmd.Parameters.Add(new SqlParameter("@PayloadJson", payloadJson));
                cmd.Parameters.Add(new SqlParameter("@HashSha256", hash));
                cmd.Parameters.Add(new SqlParameter("@EstatusSync", "Respaldado"));
                cmd.Parameters.Add(new SqlParameter("@Motivo", motivo ?? "Auto-Backup"));
                cmd.Parameters.Add(new SqlParameter("@DetalleTecnico", (object?)detalleTecnico ?? DBNull.Value));

                var res = await cmd.ExecuteScalarAsync();
                if (res != null && long.TryParse(res.ToString(), out var parsedId))
                {
                    idBackup = parsedId;
                }
            }
            catch (Exception exDb)
            {
                // Fallback resiliente: Almacenar en caché de configuración para que NUNCA se pierda el dato
                try
                {
                    var backupItem = new BuetBackupItemDto
                    {
                        IdBackup = DateTime.Now.Ticks,
                        TipoEntidad = tipoEntidad,
                        IdOrigen = idOrigen,
                        IdBue = idBue,
                        IdSivilab = idSivilab,
                        Direccion = direccion,
                        PayloadJson = payloadJson,
                        HashSha256 = hash,
                        EstatusSync = "Respaldado",
                        Motivo = motivo,
                        FechaRegistro = DateTime.Now,
                        DetalleTecnico = $"Respaldo Resiliente (Aviso SP: {exDb.Message})"
                    };

                    var cachedList = await ObtenerBackupsDesdeConfigAsync();
                    cachedList.Insert(0, backupItem);
                    if (cachedList.Count > 100) cachedList = cachedList.Take(100).ToList();
                    await SetConfigValueAsync("BUET_BACKUPS_CACHE", JsonSerializer.Serialize(cachedList));
                    idBackup = backupItem.IdBackup;
                }
                catch { }
            }

            return idBackup;
        }

        private async Task<List<BuetBackupItemDto>> ObtenerBackupsDesdeConfigAsync()
        {
            var json = await GetConfigValueAsync("BUET_BACKUPS_CACHE");
            if (string.IsNullOrWhiteSpace(json)) return new List<BuetBackupItemDto>();
            try
            {
                var opt = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                return JsonSerializer.Deserialize<List<BuetBackupItemDto>>(json, opt) ?? new List<BuetBackupItemDto>();
            }
            catch
            {
                return new List<BuetBackupItemDto>();
            }
        }


        // ==========================================
        // RESOLUCIÓN DINÁMICA DE CONFIGURACIÓN
        // ==========================================
        public async Task<BuetConfigInfoDto> ObtenerConfigInfoAsync()
        {
            var dbUrl = await GetConfigValueAsync("BUET_API_BASE_URL");
            if (string.IsNullOrWhiteSpace(dbUrl)) dbUrl = await GetConfigValueAsync("SIVILAB_API_BASE_URL");
            var effectiveUrl = !string.IsNullOrWhiteSpace(dbUrl) ? dbUrl.TrimEnd('/') : _defaultApiBaseUrl;

            var dbToken = await GetConfigValueAsync("BUET_SERVICE_TOKEN");
            var effectiveToken = !string.IsNullOrWhiteSpace(dbToken) ? dbToken.Trim() : _defaultServiceToken;

            var tokens = await ObtenerTokensAsync();
            var autoSyncStatus = await ObtenerEstadoAutoSyncAsync();

            string masked = "";
            if (!string.IsNullOrEmpty(effectiveToken))
            {
                masked = effectiveToken.Length > 16 
                    ? $"{effectiveToken.Substring(0, 10)}••••••••{effectiveToken.Substring(effectiveToken.Length - 4)}"
                    : "••••••••";
            }

            return new BuetConfigInfoDto
            {
                BaseUrl = effectiveUrl,
                HasServiceToken = !string.IsNullOrEmpty(effectiveToken),
                ActiveToken = effectiveToken,
                ActiveTokenMasked = masked,
                SyncEndpoint = _syncEndpoint,
                Source = !string.IsNullOrWhiteSpace(dbUrl) ? "Base de Datos (Plataforma SIVILAB)" : _defaultUrlSource,
                Tokens = tokens,
                AutoSync = autoSyncStatus
            };
        }

        public BuetConfigInfoDto ObtenerConfigInfo()
        {
            return ObtenerConfigInfoAsync().GetAwaiter().GetResult();
        }

        // ==========================================
        // GESTIÓN Y GENERADOR DE TOKENS DE SEGURIDAD
        // ==========================================
        public async Task<List<BuetSecurityTokenDto>> ObtenerTokensAsync()
        {
            var json = await GetConfigValueAsync("BUET_TOKENS_LIST");
            var list = new List<BuetSecurityTokenDto>();
            if (!string.IsNullOrWhiteSpace(json))
            {
                try
                {
                    var opt = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                    list = JsonSerializer.Deserialize<List<BuetSecurityTokenDto>>(json, opt) ?? new List<BuetSecurityTokenDto>();
                }
                catch { }
            }

            // Si no hay ninguno, inicializar con el token actual del sistema
            if (list.Count == 0 && !string.IsNullOrEmpty(_defaultServiceToken))
            {
                var defaultToken = new BuetSecurityTokenDto
                {
                    Id = "token-principal-sistema",
                    Nombre = "Token de Servicio Principal (Sistema)",
                    Token = _defaultServiceToken,
                    Prefijo = _defaultServiceToken.Length > 14 ? _defaultServiceToken.Substring(0, 12) + "..." : _defaultServiceToken,
                    FechaCreacion = DateTime.Now,
                    Activo = true,
                    CreadoPor = "Sistema"
                };
                list.Add(defaultToken);
                await SetConfigValueAsync("BUET_TOKENS_LIST", JsonSerializer.Serialize(list));
            }

            return list;
        }

        public async Task<BuetSecurityTokenDto> GenerarNuevoTokenAsync(string nombre, bool establecerComoActivo, string creadoPor)
        {
            // Generar 32 bytes criptográficamente seguros en Hexadecimal
            var bytes = new byte[32];
            using (var rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(bytes);
            }
            var hex = Convert.ToHexString(bytes).ToLowerInvariant();
            var tokenString = $"buet_sec_{hex}";

            return await GuardarTokenAsync(new GuardarTokenRequest
            {
                Nombre = string.IsNullOrWhiteSpace(nombre) ? $"Token BUET {DateTime.Now:yyyyMMdd_HHmm}" : nombre.Trim(),
                Token = tokenString,
                Activo = true,
                EstablecerComoActivo = establecerComoActivo
            }, creadoPor);
        }

        public async Task<BuetSecurityTokenDto> GuardarTokenAsync(GuardarTokenRequest request, string creadoPor)
        {
            var tokens = await ObtenerTokensAsync();
            var rawToken = request.Token?.Trim();
            if (string.IsNullOrWhiteSpace(rawToken))
            {
                var bytes = new byte[32];
                using (var rng = RandomNumberGenerator.Create()) rng.GetBytes(bytes);
                rawToken = $"buet_sec_{Convert.ToHexString(bytes).ToLowerInvariant()}";
            }

            var id = !string.IsNullOrWhiteSpace(request.Id) ? request.Id : Guid.NewGuid().ToString("N");
            var item = tokens.FirstOrDefault(t => t.Id == id);
            if (item == null)
            {
                item = new BuetSecurityTokenDto
                {
                    Id = id,
                    Nombre = !string.IsNullOrWhiteSpace(request.Nombre) ? request.Nombre : "Token BUET Servicio",
                    Token = rawToken,
                    Prefijo = rawToken.Length > 16 ? rawToken.Substring(0, 14) + "..." : rawToken,
                    FechaCreacion = DateTime.Now,
                    Activo = request.Activo,
                    CreadoPor = !string.IsNullOrWhiteSpace(creadoPor) ? creadoPor : "Administrador"
                };
                tokens.Insert(0, item);
            }
            else
            {
                item.Nombre = !string.IsNullOrWhiteSpace(request.Nombre) ? request.Nombre : item.Nombre;
                item.Token = rawToken;
                item.Prefijo = rawToken.Length > 16 ? rawToken.Substring(0, 14) + "..." : rawToken;
                item.Activo = request.Activo;
            }

            if (request.EstablecerComoActivo && request.Activo)
            {
                await SetConfigValueAsync("BUET_SERVICE_TOKEN", rawToken);
            }

            await SetConfigValueAsync("BUET_TOKENS_LIST", JsonSerializer.Serialize(tokens));
            return item;
        }

        public async Task<bool> ActivarTokenAsync(string id)
        {
            var tokens = await ObtenerTokensAsync();
            var target = tokens.FirstOrDefault(t => t.Id == id);
            if (target == null) return false;

            target.Activo = true;
            await SetConfigValueAsync("BUET_SERVICE_TOKEN", target.Token);
            await SetConfigValueAsync("BUET_TOKENS_LIST", JsonSerializer.Serialize(tokens));
            return true;
        }

        public async Task<bool> EliminarTokenAsync(string id)
        {
            var tokens = await ObtenerTokensAsync();
            var target = tokens.FirstOrDefault(t => t.Id == id);
            if (target == null) return false;

            tokens.Remove(target);
            await SetConfigValueAsync("BUET_TOKENS_LIST", JsonSerializer.Serialize(tokens));

            var activeToken = await GetConfigValueAsync("BUET_SERVICE_TOKEN");
            if (activeToken == target.Token)
            {
                var nextActive = tokens.FirstOrDefault(t => t.Activo);
                await SetConfigValueAsync("BUET_SERVICE_TOKEN", nextActive != null ? nextActive.Token : "");
            }

            return true;
        }

        public async Task<bool> ActualizarConfiguracionAsync(GuardarBuetConfigRequest request)
        {
            if (!string.IsNullOrWhiteSpace(request.BaseUrl))
            {
                await SetConfigValueAsync("BUET_API_BASE_URL", request.BaseUrl.Trim().TrimEnd('/'));
                await SetConfigValueAsync("SIVILAB_API_BASE_URL", request.BaseUrl.Trim().TrimEnd('/'));
            }
            if (!string.IsNullOrWhiteSpace(request.ActiveToken))
            {
                await SetConfigValueAsync("BUET_SERVICE_TOKEN", request.ActiveToken.Trim());
            }
            return true;
        }

        public bool ValidarServiceToken(string? token)
        {
            if (string.IsNullOrWhiteSpace(token)) return false;
            var cleanToken = token.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
                ? token.Substring(7).Trim()
                : token.Trim();

            // 1. Chequeo rápido con token por defecto
            if (string.Equals(cleanToken, _defaultServiceToken, StringComparison.Ordinal)) return true;

            // 2. Chequeo contra base de datos (token activo y lista de tokens)
            try
            {
                var dbToken = GetConfigValueAsync("BUET_SERVICE_TOKEN").GetAwaiter().GetResult();
                if (!string.IsNullOrWhiteSpace(dbToken) && string.Equals(cleanToken, dbToken.Trim(), StringComparison.Ordinal))
                {
                    return true;
                }

                var tokens = ObtenerTokensAsync().GetAwaiter().GetResult();
                return tokens.Any(t => t.Activo && string.Equals(cleanToken, t.Token, StringComparison.Ordinal));
            }
            catch
            {
                return false;
            }
        }

        // ==========================================
        // ESTADO DEL SINCRONIZADOR AUTOMÁTICO
        // ==========================================
        public async Task<BuetAutoSyncStatusDto> ObtenerEstadoAutoSyncAsync()
        {
            var enabledDb = await GetConfigValueAsync("BUET_SYNC_AUTO_ENABLED");
            if (!string.IsNullOrWhiteSpace(enabledDb) && bool.TryParse(enabledDb, out var enVal))
            {
                _autoSyncState.AutoSyncHabilitado = enVal;
            }

            var intervalDb = await GetConfigValueAsync("BUET_SYNC_INTERVAL_MIN");
            if (!string.IsNullOrWhiteSpace(intervalDb) && int.TryParse(intervalDb, out var intVal) && intVal > 0)
            {
                _autoSyncState.IntervaloMinutos = intVal;
            }

            return _autoSyncState;
        }

        public async Task<bool> ConfigurarAutoSyncAsync(bool habilitado, int intervaloMinutos)
        {
            _autoSyncState.AutoSyncHabilitado = habilitado;
            _autoSyncState.IntervaloMinutos = Math.Max(1, intervaloMinutos);

            await SetConfigValueAsync("BUET_SYNC_AUTO_ENABLED", habilitado.ToString());
            await SetConfigValueAsync("BUET_SYNC_INTERVAL_MIN", intervaloMinutos.ToString());
            return true;
        }

        // ==========================================
        // MOTOR DE SINCRONIZACIÓN AUTOMÁTICA COMPLETA
        // ==========================================
        public async Task<BuetSyncResultDto> EjecutarCicloCompletoSyncAsync()
        {
            var config = await ObtenerConfigInfoAsync();
            if (!config.AutoSync.AutoSyncHabilitado)
            {
                return new BuetSyncResultDto
                {
                    Exitoso = true,
                    Mensaje = "Sincronizador automático en estado pausado por configuración."
                };
            }

            _autoSyncState.UltimaEjecucion = DateTime.Now;
            _autoSyncState.ProximaEjecucion = DateTime.Now.AddMinutes(_autoSyncState.IntervaloMinutos);
            _autoSyncState.EstadoConexion = "Conectando...";

            // 1. Drenar y reintentar elementos en cola de reintento vencida
            try
            {
                await DrenarColaReintentosVencidosAsync();
            }
            catch { }

            // 2. Descarga automática (PULL de datos desde el Microservicio a SIVILAB)
            var resultadoPull = await DescargarDatosPendientesAsync();

            // 3. Envío automático (PUSH de ofertas/datos generados en SIVILAB al Microservicio)
            var resultadoPush = await EnviarPullPendienteAlMicroservicioAsync();

            var exitoTotal = resultadoPull.Exitoso && resultadoPush.Exitoso;
            var estadoAnteriorExitoso = _autoSyncState.UltimaEjecucionExitosa;

            _autoSyncState.UltimaEjecucionExitosa = exitoTotal;
            _autoSyncState.TotalCiclosCompletados++;

            if (exitoTotal)
            {
                _autoSyncState.EstadoConexion = "En línea / Sincronizado";
                // Restaurar intervalo base si se había incrementado por backoff adaptativo
                _autoSyncState.IntervaloMinutos = Math.Max(1, config.AutoSync.IntervaloMinutos);

                // Si se recuperó de una falla anterior, notificar a los administradores
                if (!estadoAnteriorExitoso && _autoSyncState.TotalCiclosCompletados > 1)
                {
                    await NotificarAdministradoresAsync(
                        "✅ Sincronización BUET: Conexión recuperada exitosamente con el Microservicio BUET.",
                        "/buzon-buet");
                }
            }
            else
            {
                _autoSyncState.EstadoConexion = "Atención / En espera de reintento adaptativo";
                // Backoff adaptativo: incrementar gradualmente el intervalo para no saturar
                _autoSyncState.IntervaloMinutos = Math.Min(10, _autoSyncState.IntervaloMinutos + 2);
                _autoSyncState.ProximaEjecucion = DateTime.Now.AddMinutes(_autoSyncState.IntervaloMinutos);
            }

            var resumen = $"Ciclo completado ({_autoSyncState.EstadoConexion}). PULL: {resultadoPull.TotalDescargados} registros recibidos (Emp: {resultadoPull.EmpresasProcesadas}, Vac: {resultadoPull.VacantesProcesadas}, Sol: {resultadoPull.SolicitantesProcesados}). PUSH: {resultadoPush.Mensaje}";
            _autoSyncState.UltimoResultado = resumen;

            await SetConfigValueAsync("BUET_SYNC_LAST_RESULT", resumen);
            await SetConfigValueAsync("BUET_SYNC_LAST_RUN", DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"));

            return new BuetSyncResultDto
            {
                Exitoso = exitoTotal,
                Mensaje = resumen,
                EmpresasProcesadas = resultadoPull.EmpresasProcesadas,
                VacantesProcesadas = resultadoPull.VacantesProcesadas,
                SolicitantesProcesados = resultadoPull.SolicitantesProcesados,
                Detalles = resultadoPull.Detalles.Concat(resultadoPush.Detalles).ToList()
            };
        }

        // ==========================================
        // PULL: DESCARGA DE DATOS PENDIENTES & CONFIRMACIÓN (ACK) CON BACKUP AUTOMÁTICO
        // ==========================================
        public async Task<BuetSyncResultDto> DescargarDatosPendientesAsync()
        {
            var resultado = new BuetSyncResultDto();
            var config = await ObtenerConfigInfoAsync();
            var targetUrl = $"{config.BaseUrl}{_syncEndpoint}";
            var activeToken = config.ActiveToken;

            var idsEmpresasRecibidas = new List<int>();
            var idsVacantesRecibidas = new List<int>();
            var idsSolicitantesRecibidos = new List<int>();

            try
            {
                var request = new HttpRequestMessage(HttpMethod.Get, targetUrl);
                await ApplyMicroserviceAuthHeadersAsync(request, activeToken);

                var response = await _httpClient.SendAsync(request);

                if (!response.IsSuccessStatusCode)
                {
                    if (response.StatusCode == System.Net.HttpStatusCode.NotFound)
                    {
                        // El microservicio interop está activo pero aún no expone /sync/pendientes
                        resultado.Exitoso = true;
                        resultado.Mensaje = "Microservicio de Interoperabilidad en línea. Endpoint de sincronización pendiente en espera de despliegue por BUET.";
                        resultado.Detalles.Add($"URL consultada: {targetUrl} (HTTP 404 en ruta)");
                        return resultado;
                    }

                    resultado.Exitoso = false;
                    resultado.Mensaje = $"El Microservicio BUET respondió con código HTTP {(int)response.StatusCode} ({response.ReasonPhrase}).";
                    resultado.Detalles.Add($"URL consultada: {targetUrl}");
                    return resultado;
                }

                var jsonString = await response.Content.ReadAsStringAsync();
                if (string.IsNullOrWhiteSpace(jsonString))
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = "Conexión exitosa. El microservicio no reportó registros pendientes en este momento.";
                    return resultado;
                }

                // 1. Respaldo Automático Inmediato del lote recibido (Inmutable)
                await CrearBackupInternoAsync(
                    "LOTE_PULL", 
                    null, 
                    null, 
                    null, 
                    "ENTRANTE", 
                    jsonString, 
                    "Auto-Backup Lote PULL BUET", 
                    $"Lote descargado desde {targetUrl}");

                var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                var payload = JsonSerializer.Deserialize<BuetSyncPayloadDto>(jsonString, options);

                if (payload == null)
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = "Respuesta recibida sin formato reconocido de lote.";
                    return resultado;
                }

                // 2. Procesar Empresas Pendientes vía Stored Procedure con Resiliencia
                if (payload.Empresas != null && payload.Empresas.Count > 0)
                {
                    foreach (var emp in payload.Empresas)
                    {
                        try
                        {
                            var rawJson = emp.RawJson ?? (emp.Payload.HasValue ? emp.Payload.Value.GetRawText() : JsonSerializer.Serialize(emp));
                            var idBuzon = await RecibirEmpresaDirectaAsync(emp.IdBue, emp.RFC, emp.RazonSocial, rawJson);
                            
                            // Auto-Backup del ítem individual
                            await CrearBackupInternoAsync("EMPRESA", idBuzon, emp.IdBue, null, "ENTRANTE", rawJson, "Auto-Backup Recepción Empresa");
                            
                            resultado.EmpresasProcesadas++;
                            idsEmpresasRecibidas.Add(emp.IdBue);
                        }
                        catch (Exception ex)
                        {
                            await RegistrarFalloYReintentoAsync("EMPRESA", emp.IdBue, ex.Message);
                            resultado.Detalles.Add($"Error al recibir Empresa BUE #{emp.IdBue}: {ex.Message}");
                        }
                    }
                }

                // 3. Procesar Vacantes Pendientes vía Stored Procedure con Resiliencia
                if (payload.Vacantes != null && payload.Vacantes.Count > 0)
                {
                    foreach (var vac in payload.Vacantes)
                    {
                        try
                        {
                            var rawJson = vac.RawJson ?? (vac.Payload.HasValue ? vac.Payload.Value.GetRawText() : JsonSerializer.Serialize(vac));
                            var idBuzon = await RecibirVacanteDirectaAsync(vac.IdBue, vac.Titulo, vac.IdEmpresaSivilab, rawJson);
                            
                            // Auto-Backup del ítem individual
                            await CrearBackupInternoAsync("VACANTE", idBuzon, vac.IdBue, null, "ENTRANTE", rawJson, "Auto-Backup Recepción Vacante");

                            resultado.VacantesProcesadas++;
                            idsVacantesRecibidas.Add(vac.IdBue);
                        }
                        catch (Exception ex)
                        {
                            await RegistrarFalloYReintentoAsync("VACANTE", vac.IdBue, ex.Message);
                            resultado.Detalles.Add($"Error al recibir Vacante BUE #{vac.IdBue}: {ex.Message}");
                        }
                    }
                }

                // 4. Procesar Solicitantes Pendientes vía Stored Procedure con Resiliencia
                if (payload.Solicitantes != null && payload.Solicitantes.Count > 0)
                {
                    foreach (var sol in payload.Solicitantes)
                    {
                        try
                        {
                            var rawJson = sol.RawJson ?? (sol.Payload.HasValue ? sol.Payload.Value.GetRawText() : JsonSerializer.Serialize(sol));
                            var idBuzon = await RecibirSolicitanteDirectaAsync(sol.IdBue, sol.CURP, sol.NombreCompleto, rawJson);
                            
                            // Auto-Backup del ítem individual
                            await CrearBackupInternoAsync("SOLICITANTE", idBuzon, sol.IdBue, null, "ENTRANTE", rawJson, "Auto-Backup Recepción Solicitante");

                            resultado.SolicitantesProcesados++;
                            idsSolicitantesRecibidos.Add(sol.IdBue);
                        }
                        catch (Exception ex)
                        {
                            await RegistrarFalloYReintentoAsync("SOLICITANTE", sol.IdBue, ex.Message);
                            resultado.Detalles.Add($"Error al recibir Solicitante BUE #{sol.IdBue}: {ex.Message}");
                        }
                    }
                }

                // 5. Confirmar (ACK) al Microservicio los IDs descargados
                if (idsEmpresasRecibidas.Count > 0 || idsVacantesRecibidas.Count > 0 || idsSolicitantesRecibidos.Count > 0)
                {
                    try
                    {
                        var ackPayload = new
                        {
                            Empresas = idsEmpresasRecibidas,
                            Vacantes = idsVacantesRecibidas,
                            Solicitantes = idsSolicitantesRecibidos,
                            FechaConfirmacion = DateTime.Now
                        };
                        var ackRequest = new HttpRequestMessage(HttpMethod.Post, $"{config.BaseUrl}/sync/ack")
                        {
                            Content = new StringContent(JsonSerializer.Serialize(ackPayload), Encoding.UTF8, "application/json")
                        };
                        await ApplyMicroserviceAuthHeadersAsync(ackRequest, activeToken);
                        await _httpClient.SendAsync(ackRequest);
                    }
                    catch (Exception exAck)
                    {
                        resultado.Detalles.Add($"Aviso de confirmación ACK: {exAck.Message}");
                    }

                    // 6. Notificación a los Administradores y Consejeros
                    if (resultado.TotalDescargados > 0)
                    {
                        await NotificarAdministradoresAsync(
                            $"📥 Buzón BUET: Se han descargado {resultado.TotalDescargados} nuevos registros (Empresas: {resultado.EmpresasProcesadas}, Vacantes: {resultado.VacantesProcesadas}, Solicitantes: {resultado.SolicitantesProcesados}) con respaldo automático generado.",
                            "/buzon-buet");
                    }
                }

                resultado.Exitoso = true;
                resultado.Mensaje = $"Descarga finalizada. Total procesados: {resultado.TotalDescargados} (Empresas: {resultado.EmpresasProcesadas}, Vacantes: {resultado.VacantesProcesadas}, Solicitantes: {resultado.SolicitantesProcesados}).";
                return resultado;
            }
            catch (HttpRequestException httpEx)
            {
                resultado.Exitoso = false;
                resultado.Mensaje = $"No fue posible conectar con el Microservicio BUET en '{targetUrl}'. Verifique que el servicio esté en línea o configurado correctamente.";
                resultado.Detalles.Add($"Detalle de conexión: {httpEx.Message}");
                return resultado;
            }
            catch (Exception ex)
            {
                resultado.Exitoso = false;
                resultado.Mensaje = $"Excepción durante la sincronización con el Microservicio BUET: {ex.Message}";
                resultado.Detalles.Add(ex.StackTrace ?? "");
                return resultado;
            }
        }


        // ==========================================
        // PUSH: ENVÍO DE DATOS SIVILAB AL MICROSERVICIO & ESPERA DE RESPUESTA
        // ==========================================
        public async Task<BuetSyncResultDto> EnviarPullPendienteAlMicroservicioAsync()
        {
            var resultado = new BuetSyncResultDto();
            var config = await ObtenerConfigInfoAsync();
            var targetUrl = $"{config.BaseUrl}/sivilab/batch";
            var activeToken = config.ActiveToken;

            try
            {
                // Consultar empresas, vacantes y candidatos ya despachados exitosamente (caché BUET_BACKUPS_CACHE + tablas de historial) y origen BUET (Regla 1)
                var empresasYaEnviadas = new HashSet<int>();
                var vacantesYaEnviadasCache = new HashSet<int>();
                var solicitantesYaEnviadosCache = new HashSet<int>();
                var rfcsOrigenBuet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var foliosOrigenBuet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                try
                {
                    var cachedBackups = await ObtenerBackupsDesdeConfigAsync();
                    foreach (var b in cachedBackups)
                    {
                        if (string.Equals(b.Direccion, "SALIENTE", StringComparison.OrdinalIgnoreCase)
                            && b.IdSivilab.HasValue
                            && (!string.IsNullOrEmpty(b.Motivo) && (b.Motivo.StartsWith("Outbox ", StringComparison.OrdinalIgnoreCase) || b.Motivo.StartsWith("Envío ", StringComparison.OrdinalIgnoreCase))))
                        {
                            if (string.Equals(b.TipoEntidad, "EMPRESA", StringComparison.OrdinalIgnoreCase))
                                empresasYaEnviadas.Add(b.IdSivilab.Value);
                            else if (string.Equals(b.TipoEntidad, "VACANTE", StringComparison.OrdinalIgnoreCase))
                                vacantesYaEnviadasCache.Add(b.IdSivilab.Value);
                            else if (string.Equals(b.TipoEntidad, "CANDIDATO", StringComparison.OrdinalIgnoreCase) || string.Equals(b.TipoEntidad, "SOLICITANTE", StringComparison.OrdinalIgnoreCase))
                                solicitantesYaEnviadosCache.Add(b.IdSivilab.Value);
                        }
                    }

                    using var connDup = new SqlConnection(GetConnectionString());
                    await connDup.OpenAsync();
                    using var cmdDup = connDup.CreateCommand();
                    cmdDup.CommandText = @"
                        IF OBJECT_ID('BuetMicroservicioEnvios', 'U') IS NOT NULL
                            SELECT DISTINCT IdSivilab FROM BuetMicroservicioEnvios WHERE TipoEntidad = 'EMPRESA' AND Exitoso = 1 AND IdSivilab IS NOT NULL;
                        IF OBJECT_ID('Bue_Backups_Historial', 'U') IS NOT NULL
                            SELECT DISTINCT IdSivilab FROM Bue_Backups_Historial
                            WHERE TipoEntidad = 'EMPRESA'
                              AND Direccion = 'SALIENTE'
                              AND IdSivilab IS NOT NULL
                              AND (Motivo LIKE 'Outbox %' OR Motivo LIKE 'Envío %');";
                    using var rDup = await cmdDup.ExecuteReaderAsync();
                    do
                    {
                        while (await rDup.ReadAsync())
                        {
                            if (!rDup.IsDBNull(0)) empresasYaEnviadas.Add(rDup.GetInt32(0));
                        }
                    } while (await rDup.NextResultAsync());

                    using var cmdBuetOrig = connDup.CreateCommand();
                    cmdBuetOrig.CommandText = @"
                        IF OBJECT_ID('Bue_Empresas_Pendientes', 'U') IS NOT NULL
                            SELECT DISTINCT RFC, CAST(IdBue AS VARCHAR(50)) AS IdBueStr
                            FROM Bue_Empresas_Pendientes
                            WHERE Estatus = 'Incorporado'";
                    using var rOrig = await cmdBuetOrig.ExecuteReaderAsync();
                    while (await rOrig.ReadAsync())
                    {
                        var rfcVal = rOrig.IsDBNull(0) ? null : rOrig.GetString(0)?.Trim();
                        var idBueVal = rOrig.IsDBNull(1) ? null : rOrig.GetString(1)?.Trim();
                        if (!string.IsNullOrWhiteSpace(rfcVal)) rfcsOrigenBuet.Add(rfcVal);
                        if (!string.IsNullOrWhiteSpace(idBueVal)) foliosOrigenBuet.Add(idBueVal);
                    }
                }
                catch { }

                // Consultar empresas propias de SIVILAB con PublicarBUE = true que aún no han sido despachadas
                var empresasPublicables = (await _context.Empresas
                    .AsNoTracking()
                    .Where(e => e.PublicarBUE == true)
                    .OrderByDescending(e => e.CveEmpresa)
                    .Take(50)
                    .Select(e => new
                    {
                        IdSivilab = e.CveEmpresa,
                        Rfc = e.RFC,
                        Nombre = e.Nombre,
                        Email = e.Email,
                        Telefono = e.Telefono,
                        Direccion = e.Direccion,
                        CodigoPostal = e.CodigoPostal,
                        FolioSIISNE = e.FolioSIISNE,
                        Contacto = e.Entrevistador
                    })
                    .ToListAsync())
                    .Where(e => !empresasYaEnviadas.Contains(e.IdSivilab)
                             && (string.IsNullOrWhiteSpace(e.Rfc) || !rfcsOrigenBuet.Contains(e.Rfc.Trim()))
                             && (string.IsNullOrWhiteSpace(e.FolioSIISNE) || !foliosOrigenBuet.Contains(e.FolioSIISNE.Trim())))
                    .Take(25)
                    .ToList();

                // Consultar vacantes propias de SIVILAB con PublicarBUE = true (excluyendo las incorporadas desde BUET o ya enviadas)
                var buetVacIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var buetVacJsons = new List<string>();
                var vacantesYaEnviadas = new HashSet<int>(vacantesYaEnviadasCache);
                try
                {
                    using var connVacOrig = new SqlConnection(GetConnectionString());
                    await connVacOrig.OpenAsync();
                    using var cmdVacOrig = connVacOrig.CreateCommand();
                    cmdVacOrig.CommandText = @"
                        SELECT CAST(IdBue AS VARCHAR(50)) AS IdBue, ISNULL(JsonData, '') AS JsonData FROM Bue_Vacantes_Pendientes WHERE Estatus = 'Incorporado';
                        IF OBJECT_ID('BuetMicroservicioEnvios', 'U') IS NOT NULL
                            SELECT DISTINCT IdSivilab FROM BuetMicroservicioEnvios WHERE TipoEntidad = 'VACANTE' AND Exitoso = 1 AND IdSivilab IS NOT NULL;";
                    using var rVacOrig = await cmdVacOrig.ExecuteReaderAsync();
                    while (await rVacOrig.ReadAsync())
                    {
                        var idB = rVacOrig.IsDBNull(0) ? "" : rVacOrig.GetString(0).Trim();
                        var j = rVacOrig.IsDBNull(1) ? "" : rVacOrig.GetString(1);
                        if (!string.IsNullOrEmpty(idB) && idB != "0") buetVacIds.Add(idB);
                        if (!string.IsNullOrEmpty(j)) buetVacJsons.Add(j);
                    }
                    if (await rVacOrig.NextResultAsync())
                    {
                        while (await rVacOrig.ReadAsync())
                        {
                            if (!rVacOrig.IsDBNull(0)) vacantesYaEnviadas.Add(rVacOrig.GetInt32(0));
                        }
                    }
                }
                catch { }

                var vacantesPublicables = (await _context.Vacantes
                    .AsNoTracking()
                    .Where(v => v.PublicarBUE == true && (v.Estatus == 8 || v.Estatus == 1 || v.Estatus == null))
                    .OrderByDescending(v => v.CveVacante)
                    .Take(50)
                    .Select(v => new
                    {
                        IdSivilab = v.CveVacante,
                        IdEmpresaSivilab = v.CveEmpresa,
                        Titulo = v.PuestoOfrecido,
                        Salario = v.Salario,
                        NoPlazas = v.NoPlazas,
                        CveMunicipio = v.CveMunicipio,
                        FechaRegistro = v.Fecha,
                        NoVacante = v.NoVacante,
                        FolioSIISNE = v.FolioSIISNE
                    })
                    .ToListAsync())
                    .Where(v => !vacantesYaEnviadas.Contains(v.IdSivilab)
                             && (string.IsNullOrWhiteSpace(v.FolioSIISNE) || !buetVacIds.Contains(v.FolioSIISNE.Trim()))
                             && (string.IsNullOrWhiteSpace(v.NoVacante) || !buetVacJsons.Any(j => j.Contains(v.NoVacante.Trim(), StringComparison.OrdinalIgnoreCase))))
                    .Take(25)
                    .ToList();

                // Consultar solicitantes propios de SIVILAB con PublicarBUE = true (excluyendo los incorporados desde BUET o ya enviados)
                var buetOrigIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var buetOrigCurps = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var solicitantesYaEnviados = new HashSet<int>(solicitantesYaEnviadosCache);
                try
                {
                    using var connOrig = new SqlConnection(GetConnectionString());
                    await connOrig.OpenAsync();
                    using var cmdOrig = connOrig.CreateCommand();
                    cmdOrig.CommandText = @"
                        SELECT CAST(IdBue AS VARCHAR(50)) AS IdBue, CURP FROM Bue_Solicitantes_Pendientes WHERE Estatus = 'Incorporado';
                        IF OBJECT_ID('BuetMicroservicioEnvios', 'U') IS NOT NULL
                            SELECT DISTINCT IdSivilab FROM BuetMicroservicioEnvios WHERE TipoEntidad IN ('SOLICITANTE', 'CANDIDATO') AND Exitoso = 1 AND IdSivilab IS NOT NULL;";
                    using var rOrig = await cmdOrig.ExecuteReaderAsync();
                    while (await rOrig.ReadAsync())
                    {
                        var idB = rOrig.IsDBNull(0) ? "" : rOrig.GetString(0).Trim();
                        var crp = rOrig.IsDBNull(1) ? "" : rOrig.GetString(1).Trim();
                        if (!string.IsNullOrEmpty(idB) && idB != "0") buetOrigIds.Add(idB);
                        if (!string.IsNullOrEmpty(crp)) buetOrigCurps.Add(crp);
                    }
                    if (await rOrig.NextResultAsync())
                    {
                        while (await rOrig.ReadAsync())
                        {
                            if (!rOrig.IsDBNull(0)) solicitantesYaEnviados.Add(rOrig.GetInt32(0));
                        }
                    }
                }
                catch { }

                var solicitantesPublicables = (await _context.Solicitantes
                    .AsNoTracking()
                    .Where(s => s.PublicarBUE == true)
                    .OrderByDescending(s => s.CveSolicitante)
                    .Take(50)
                    .Select(s => new
                    {
                        IdSivilab = s.CveSolicitante,
                        Curp = s.Curp,
                        FolioSiisne = s.FolioSiisne,
                        Nombre = (s.Nombre + " " + (s.Paterno ?? "") + " " + (s.Materno ?? "")).Trim(),
                        Email = s.Email,
                        Telefono = s.Telefono,
                        FechaRegistro = s.Fecha_Alta
                    })
                    .ToListAsync())
                    .Where(s => !solicitantesYaEnviados.Contains(s.IdSivilab)
                             && (string.IsNullOrWhiteSpace(s.FolioSiisne) || !buetOrigIds.Contains(s.FolioSiisne.Trim()))
                             && (string.IsNullOrWhiteSpace(s.Curp) || !buetOrigCurps.Contains(s.Curp.Trim())))
                    .Take(25)
                    .ToList();

                if (empresasPublicables.Count == 0 && vacantesPublicables.Count == 0 && solicitantesPublicables.Count == 0)
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = "No hay datos locales pendientes de enviar al microservicio.";
                    return resultado;
                }

                var batchPayload = new
                {
                    Origen = "SIVILAB_CHIAPAS",
                    FechaEnvio = DateTime.Now,
                    TotalEmpresas = empresasPublicables.Count,
                    TotalOfertas = vacantesPublicables.Count,
                    TotalCandidatos = solicitantesPublicables.Count,
                    Empresas = empresasPublicables,
                    Ofertas = vacantesPublicables,
                    Candidatos = solicitantesPublicables
                };

                var outboxUrl = $"{config.BaseUrl}/outbox/events";
                int empEnviadasOk = 0;
                int vacEnviadasOk = 0;
                int candEnviadosOk = 0;

                // 1. Enviar empresas certificadas pendientes
                foreach (var emp in empresasPublicables)
                {
                    try
                    {
                        var resEmp = await EnviarEmpresaDirectaAlMicroservicioAsync(emp.IdSivilab);
                        if (resEmp.Exitoso) empEnviadasOk++;
                        else resultado.Detalles.Add($"Microservicio respondió {resEmp.StatusCode} al enviar empresa #{emp.IdSivilab}: {resEmp.Mensaje}");
                    }
                    catch (Exception exEmp)
                    {
                        resultado.Detalles.Add($"Error enviando empresa #{emp.IdSivilab} al outbox: {exEmp.Message}");
                    }
                }

                // 2. Enviar vacantes certificadas pendientes
                foreach (var vac in vacantesPublicables)
                {
                    try
                    {
                        var resVac = await EnviarVacanteDirectaAlMicroservicioAsync(vac.IdSivilab);
                        if (resVac.Exitoso) vacEnviadasOk++;
                        else resultado.Detalles.Add($"Microservicio respondió {resVac.StatusCode} al enviar vacante #{vac.IdSivilab}: {resVac.Mensaje}");
                    }
                    catch (Exception exVac)
                    {
                        resultado.Detalles.Add($"Error enviando vacante #{vac.IdSivilab} al outbox: {exVac.Message}");
                    }
                }

                // 3. Enviar solicitantes/candidatos certificados pendientes
                foreach (var sol in solicitantesPublicables)
                {
                    try
                    {
                        var resSol = await EnviarCandidatoDirectoAlMicroservicioAsync(sol.IdSivilab);
                        if (resSol.Exitoso) candEnviadosOk++;
                        else resultado.Detalles.Add($"Microservicio respondió {resSol.StatusCode} al enviar candidato #{sol.IdSivilab}: {resSol.Mensaje}");
                    }
                    catch (Exception exSol)
                    {
                        resultado.Detalles.Add($"Error enviando candidato #{sol.IdSivilab} al outbox: {exSol.Message}");
                    }
                }

                int totalEnviados = empEnviadasOk + vacEnviadasOk + candEnviadosOk;
                if (totalEnviados > 0)
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = $"Despacho Outbox finalizado ({totalEnviados} eventos a {outboxUrl}): Emp={empEnviadasOk}, Vac={vacEnviadasOk}, Cand={candEnviadosOk}.";
                }
                else
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = $"Se procesaron Emp={empresasPublicables.Count}, Vac={vacantesPublicables.Count}, Cand={solicitantesPublicables.Count} en espera de ciclo de red.";
                }

                return resultado;
            }
            catch (Exception ex)
            {
                resultado.Exitoso = false;
                resultado.Mensaje = $"Aviso al enviar lote SIVILAB al microservicio: {ex.Message}";
                return resultado;
            }
        }

        public async Task<BuetEnvioResultadoDto> EnviarEmpresaDirectaAlMicroservicioAsync(int cveEmpresa)
        {
            var res = new BuetEnvioResultadoDto();
            var empresa = await _context.Empresas.AsNoTracking().FirstOrDefaultAsync(e => e.CveEmpresa == cveEmpresa);
            if (empresa == null)
            {
                res.Exitoso = false;
                res.StatusCode = 404;
                res.Mensaje = $"Empresa #{cveEmpresa} no encontrada en SIVILAB.";
                return res;
            }

            // Evitar re-sincronización hacia BUET de empresas que ya provienen de BUET
            try
            {
                using var connOrig = new SqlConnection(GetConnectionString());
                await connOrig.OpenAsync();
                using var cmdOrig = connOrig.CreateCommand();
                cmdOrig.CommandText = @"
                    SELECT TOP 1 1 FROM Bue_Empresas_Pendientes
                    WHERE Estatus = 'Incorporado'
                      AND ((@Folio IS NOT NULL AND @Folio <> '' AND CAST(IdBue AS VARCHAR(50)) = @Folio)
                           OR (@Rfc IS NOT NULL AND @Rfc <> '' AND UPPER(LTRIM(RTRIM(RFC))) = UPPER(LTRIM(RTRIM(@Rfc)))))";
                cmdOrig.Parameters.Add(new SqlParameter("@Folio", (object?)empresa.FolioSIISNE?.Trim() ?? DBNull.Value));
                cmdOrig.Parameters.Add(new SqlParameter("@Rfc", (object?)empresa.RFC?.Trim() ?? DBNull.Value));
                var esOrigenBuet = await cmdOrig.ExecuteScalarAsync();
                if (esOrigenBuet != null)
                {
                    res.Exitoso = false;
                    res.StatusCode = 409;
                    res.Mensaje = $"La empresa #{cveEmpresa} proviene de BUET y ya fue incorporada a SIVILAB; no requiere sincronizarse nuevamente hacia BUET.";
                    return res;
                }
            }
            catch { }

            var config = await ObtenerConfigInfoAsync();
            var outboxUrl = $"{config.BaseUrl}/outbox/events";
            var activeToken = config.ActiveToken;
            var correlationId = Guid.NewGuid().ToString();

            var empresaUuid = !string.IsNullOrWhiteSpace(empresa.NoEmpresa) && Guid.TryParse(empresa.NoEmpresa, out _)
                ? empresa.NoEmpresa.Trim().ToLower()
                : Guid.NewGuid().ToString();

            var emailValidado = !string.IsNullOrWhiteSpace(empresa.Email) && empresa.Email.Contains("@")
                ? empresa.Email.Trim()
                : "contacto@empleos.chiapas.gob.mx";

            var telefonoValidado = !string.IsNullOrWhiteSpace(empresa.Telefono)
                ? empresa.Telefono.Trim()
                : "9610000000";

            var nowIso = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");

            // Evitar 404 en BUET: EMPRESA_SELLO_FEDERAL_ASIGNADO requiere que la empresa ya exista en BUET.
            // Si nunca se ha enviado EMPRESA_MIGRADA_DESDE_SIVILAB (ni llegó desde BUET), migrar primero.
            var backupsEmpresa = await ObtenerBackupsAsync("EMPRESA", 500);
            bool yaMigradaABuet = backupsEmpresa.Any(b =>
                b.IdSivilab == cveEmpresa
                && (
                    (string.Equals(b.Direccion, "SALIENTE", StringComparison.OrdinalIgnoreCase)
                     && !string.IsNullOrEmpty(b.PayloadJson)
                     && b.PayloadJson.Contains(BuetTiposEvento.EMPRESA_MIGRADA_DESDE_SIVILAB, StringComparison.OrdinalIgnoreCase))
                    || string.Equals(b.Direccion, "ENTRANTE", StringComparison.OrdinalIgnoreCase)
                ));

            var eventPayload = new OutboxEventEnvelopeDto
            {
                CorrelationId = correlationId,
                TipoEvento = (empresa.PublicarBUE && yaMigradaABuet)
                    ? BuetTiposEvento.EMPRESA_SELLO_FEDERAL_ASIGNADO
                    : BuetTiposEvento.EMPRESA_MIGRADA_DESDE_SIVILAB,
                TipoEntidad = "EMPRESA",
                EntidadIdOrigen = empresaUuid,
                SistemaOrigen = "SIVILAB",
                SistemaDestino = "BUET",
                VersionContrato = "1.0",
                Payload = new BuetEmpresaContractPayload
                {
                    Id = empresaUuid,
                    Nombre = empresa.Nombre ?? "Empresa SIVILAB",
                    NombreLegal = empresa.Nombre ?? "Empresa SIVILAB",
                    Rfc = !string.IsNullOrWhiteSpace(empresa.RFC) ? empresa.RFC.Trim() : "XAXX010101000",
                    ActividadEconomicaId = empresa.CveActividad.HasValue && empresa.CveActividad.Value > 0 ? empresa.CveActividad.Value : 1,
                    TamanoEmpresaId = empresa.CveNoTrab.HasValue && empresa.CveNoTrab.Value > 0 ? (int)empresa.CveNoTrab.Value : 1,
                    DireccionFiscal = !string.IsNullOrWhiteSpace($"{empresa.Direccion ?? ""} {empresa.NumExterior ?? ""}".Trim())
                        ? $"{empresa.Direccion ?? ""} {empresa.NumExterior ?? ""}".Trim()
                        : "Domicilio Conocido",
                    CodigoPostal = !string.IsNullOrWhiteSpace(empresa.CodigoPostal) ? empresa.CodigoPostal.Trim() : "29000",
                    TelefonoEmpresa = telefonoValidado,
                    EmailEmpresa = emailValidado,
                    NombreContactoRh = !string.IsNullOrWhiteSpace(empresa.Entrevistador ?? empresa.PSServicio)
                        ? (empresa.Entrevistador ?? empresa.PSServicio)!.Trim()
                        : "Recursos Humanos",
                    PuestoContactoRh = !string.IsNullOrWhiteSpace(empresa.PuestoPSS) ? empresa.PuestoPSS.Trim() : "Recursos Humanos",
                    TelefonoContactoTh = telefonoValidado,
                    EmailContactoRh = emailValidado,
                    HorarioEntrevista = empresa.HorarioEntr,
                    DiasEntrevistas = empresa.DiaEntr,
                    FolioSiisne = empresa.FolioSIISNE,
                    EstatusEmpresa = "ACTIVO",
                    FechaRegistro = nowIso,
                    FechaActualizacion = nowIso
                }
            };

            var jsonEvt = JsonSerializer.Serialize(eventPayload);
            res.CorrelationId = correlationId;
            res.PayloadEnviado = jsonEvt;

            try
            {
                var req = new HttpRequestMessage(HttpMethod.Post, outboxUrl)
                {
                    Content = new StringContent(jsonEvt, Encoding.UTF8, "application/json")
                };
                req.Headers.TryAddWithoutValidation("X-Correlation-Id", correlationId);
                await ApplyMicroserviceAuthHeadersAsync(req, activeToken);

                var resp = await _httpClient.SendAsync(req);
                res.StatusCode = (int)resp.StatusCode;
                var respContent = await resp.Content.ReadAsStringAsync();
                res.RespuestaServidor = respContent;

                if (resp.IsSuccessStatusCode)
                {
                    res.Exitoso = true;
                    try
                    {
                        using var doc = JsonDocument.Parse(respContent);
                        if (doc.RootElement.TryGetProperty("id", out var idProp))
                        {
                            res.RemoteId = idProp.GetString() ?? idProp.GetInt64().ToString();
                        }
                    }
                    catch { }

                    res.Mensaje = $"Empresa entregada con éxito al Microservicio BUET (HTTP {(int)resp.StatusCode} Created). Evento Outbox #{res.RemoteId ?? correlationId}.";

                    // Registrar en backup inmutable
                    await CrearBackupInternoAsync(
                        "EMPRESA",
                        empresa.CveEmpresa,
                        empresa.CveEmpresa,
                        empresa.CveEmpresa,
                        "SALIENTE",
                        jsonEvt,
                        "Envío Directo a Microservicio BUET",
                        $"Destino: {outboxUrl}. Evento #{res.RemoteId}");
                }
                else
                {
                    res.Exitoso = false;
                    res.Mensaje = $"Microservicio BUET respondió HTTP {(int)resp.StatusCode}: {respContent}";
                }

                return res;
            }
            catch (Exception ex)
            {
                res.Exitoso = false;
                res.StatusCode = 500;
                res.Mensaje = $"Error de comunicación con el microservicio BUET: {ex.Message}";
                return res;
            }
        }

        private async Task<BuetEnvioResultadoDto> DespacharOutboxGenericoAsync(
            string tipoEvento,
            string tipoEntidad,
            string entidadIdOrigen,
            object payload,
            int idSivilabNumerico,
            string? correlationId = null)
        {
            var res = new BuetEnvioResultadoDto();
            var config = await ObtenerConfigInfoAsync();
            var outboxUrl = $"{config.BaseUrl}/outbox/events";
            var activeToken = config.ActiveToken;
            var corrId = !string.IsNullOrWhiteSpace(correlationId) ? correlationId.Trim() : Guid.NewGuid().ToString();

            var envelope = new OutboxEventEnvelopeDto
            {
                CorrelationId = corrId,
                TipoEvento = tipoEvento,
                TipoEntidad = tipoEntidad,
                EntidadIdOrigen = entidadIdOrigen,
                SistemaOrigen = "SIVILAB",
                SistemaDestino = "BUET",
                VersionContrato = "1.0",
                Payload = payload
            };

            var jsonEvt = JsonSerializer.Serialize(envelope);
            res.CorrelationId = corrId;
            res.PayloadEnviado = jsonEvt;

            try
            {
                var req = new HttpRequestMessage(HttpMethod.Post, outboxUrl)
                {
                    Content = new StringContent(jsonEvt, Encoding.UTF8, "application/json")
                };
                req.Headers.TryAddWithoutValidation("X-Correlation-Id", corrId);
                await ApplyMicroserviceAuthHeadersAsync(req, activeToken);

                var resp = await _httpClient.SendAsync(req);
                res.StatusCode = (int)resp.StatusCode;
                var respContent = await resp.Content.ReadAsStringAsync();
                res.RespuestaServidor = respContent;

                if (resp.IsSuccessStatusCode)
                {
                    res.Exitoso = true;
                    try
                    {
                        using var doc = JsonDocument.Parse(respContent);
                        if (doc.RootElement.TryGetProperty("id", out var idProp))
                        {
                            res.RemoteId = idProp.GetString() ?? idProp.GetInt64().ToString();
                        }
                    }
                    catch { }

                    res.Mensaje = $"{tipoEntidad} entregada al Microservicio BUET (HTTP {(int)resp.StatusCode}).";
                    await CrearBackupInternoAsync(
                        tipoEntidad,
                        idSivilabNumerico,
                        idSivilabNumerico,
                        idSivilabNumerico,
                        "SALIENTE",
                        jsonEvt,
                        $"Outbox {tipoEvento}",
                        $"Destino: {outboxUrl}. CorrelationId: {corrId}");
                }
                else
                {
                    res.Exitoso = false;
                    res.Mensaje = $"Microservicio BUET respondió HTTP {(int)resp.StatusCode}: {respContent}";
                }
                return res;
            }
            catch (Exception ex)
            {
                res.Exitoso = false;
                res.StatusCode = 500;
                res.Mensaje = $"Error de comunicación con el microservicio BUET: {ex.Message}";
                return res;
            }
        }

        public async Task<BuetEnvioResultadoDto> EnviarVacanteDirectaAlMicroservicioAsync(int cveVacante)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SivilabDbContext>();
            db.Database.SetCommandTimeout(90);

            var vacante = await db.Vacantes
                .Include(v => v.Empresa)
                .FirstOrDefaultAsync(v => v.CveVacante == cveVacante);

            if (vacante == null)
            {
                return new BuetEnvioResultadoDto { Exitoso = false, StatusCode = 404, Mensaje = $"Vacante #{cveVacante} no encontrada." };
            }

            // Evitar re-sincronización hacia BUET de vacantes que ya provienen de BUET
            try
            {
                using var connOrig = new SqlConnection(GetConnectionString());
                await connOrig.OpenAsync();
                using var cmdOrig = connOrig.CreateCommand();
                cmdOrig.CommandText = @"
                    SELECT TOP 1 1 FROM Bue_Vacantes_Pendientes
                    WHERE Estatus = 'Incorporado'
                      AND ((@Folio IS NOT NULL AND @Folio <> '' AND CAST(IdBue AS VARCHAR(50)) = @Folio)
                           OR (@NoVac IS NOT NULL AND @NoVac <> '' AND JsonData LIKE '%' + @NoVac + '%'))";
                cmdOrig.Parameters.Add(new SqlParameter("@Folio", (object?)vacante.FolioSIISNE?.Trim() ?? DBNull.Value));
                cmdOrig.Parameters.Add(new SqlParameter("@NoVac", (object?)vacante.NoVacante?.Trim() ?? DBNull.Value));
                var esOrigenBuet = await cmdOrig.ExecuteScalarAsync();
                if (esOrigenBuet != null)
                {
                    return new BuetEnvioResultadoDto
                    {
                        Exitoso = false,
                        StatusCode = 409,
                        Mensaje = $"La oferta #{cveVacante} proviene de BUET y ya fue incorporada a SIVILAB; no requiere sincronizarse nuevamente hacia BUET."
                    };
                }
            }
            catch { }

            // Regla 3: Orden obligatorio Empresa (201) -> Vacante
            if (vacante.CveEmpresa.HasValue && vacante.Empresa != null)
            {
                var cveEmp = vacante.CveEmpresa.Value;
                bool empresaYaEnBuet = false;
                try
                {
                    var cachedBackups = await ObtenerBackupsDesdeConfigAsync();
                    empresaYaEnBuet = cachedBackups.Any(b =>
                        string.Equals(b.TipoEntidad, "EMPRESA", StringComparison.OrdinalIgnoreCase)
                        && string.Equals(b.Direccion, "SALIENTE", StringComparison.OrdinalIgnoreCase)
                        && b.IdSivilab == cveEmp
                        && !string.IsNullOrEmpty(b.Motivo)
                        && (b.Motivo.StartsWith("Outbox ", StringComparison.OrdinalIgnoreCase) || b.Motivo.StartsWith("Envío ", StringComparison.OrdinalIgnoreCase)));

                    if (!empresaYaEnBuet)
                    {
                        using var connOrd = new SqlConnection(GetConnectionString());
                        await connOrd.OpenAsync();
                        using var cmdOrd = connOrd.CreateCommand();
                        cmdOrd.CommandText = @"
                            SELECT CASE
                                WHEN (OBJECT_ID('BuetMicroservicioEnvios', 'U') IS NOT NULL AND EXISTS (SELECT 1 FROM BuetMicroservicioEnvios WHERE TipoEntidad = 'EMPRESA' AND Exitoso = 1 AND IdSivilab = @CveEmp))
                                  OR (OBJECT_ID('Bue_Backups_Historial', 'U') IS NOT NULL AND EXISTS (SELECT 1 FROM Bue_Backups_Historial WHERE TipoEntidad = 'EMPRESA' AND Direccion = 'SALIENTE' AND IdSivilab = @CveEmp AND (Motivo LIKE 'Outbox %' OR Motivo LIKE 'Envío %')))
                                  OR (@Rfc IS NOT NULL AND OBJECT_ID('Bue_Empresas_Pendientes', 'U') IS NOT NULL AND EXISTS (SELECT 1 FROM Bue_Empresas_Pendientes WHERE Estatus = 'Incorporado' AND RFC = @Rfc))
                                THEN 1 ELSE 0 END";
                        cmdOrd.Parameters.Add(new SqlParameter("@CveEmp", cveEmp));
                        cmdOrd.Parameters.Add(new SqlParameter("@Rfc", (object?)vacante.Empresa.RFC?.Trim() ?? DBNull.Value));
                        var scalar = await cmdOrd.ExecuteScalarAsync();
                        empresaYaEnBuet = Convert.ToInt32(scalar) == 1;
                    }
                }
                catch { }

                if (!empresaYaEnBuet)
                {
                    var resEmpresa = await EnviarEmpresaDirectaAlMicroservicioAsync(vacante.CveEmpresa.Value);
                    if (!resEmpresa.Exitoso)
                    {
                        return new BuetEnvioResultadoDto
                        {
                            Exitoso = false,
                            StatusCode = resEmpresa.StatusCode,
                            Mensaje = $"No se pudo enviar la vacante porque primero falló el envío de la empresa #{vacante.CveEmpresa.Value}: {resEmpresa.Mensaje}"
                        };
                    }
                    await db.Entry(vacante.Empresa).ReloadAsync();
                }
            }

            string vacUuid;
            bool cambioIds = false;
            if (!string.IsNullOrWhiteSpace(vacante.NoVacante) && Guid.TryParse(vacante.NoVacante.Trim(), out var parsedVacGuid))
            {
                vacUuid = parsedVacGuid.ToString().ToLower();
            }
            else
            {
                if (string.IsNullOrWhiteSpace(vacante.FolioSIISNE) && !string.IsNullOrWhiteSpace(vacante.NoVacante))
                {
                    vacante.FolioSIISNE = vacante.NoVacante.Trim();
                }
                vacUuid = Guid.NewGuid().ToString().ToLower();
                vacante.NoVacante = vacUuid;
                cambioIds = true;
            }

            string empUuid;
            if (vacante.Empresa != null && !string.IsNullOrWhiteSpace(vacante.Empresa.NoEmpresa) && Guid.TryParse(vacante.Empresa.NoEmpresa.Trim(), out var parsedEmpGuid))
            {
                empUuid = parsedEmpGuid.ToString().ToLower();
            }
            else
            {
                empUuid = Guid.NewGuid().ToString().ToLower();
                if (vacante.Empresa != null)
                {
                    if (string.IsNullOrWhiteSpace(vacante.Empresa.FolioSIISNE) && !string.IsNullOrWhiteSpace(vacante.Empresa.NoEmpresa))
                    {
                        vacante.Empresa.FolioSIISNE = vacante.Empresa.NoEmpresa.Trim();
                    }
                    vacante.Empresa.NoEmpresa = empUuid;
                    cambioIds = true;
                }
            }

            if (cambioIds)
            {
                await db.SaveChangesAsync();
            }

            var nowIso = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");
            var payload = new BuetVacanteContractPayload
            {
                Id = vacUuid,
                Folio = $"VAC-{vacante.CveVacante}",
                EmpresaId = empUuid,
                OcupacionId = vacante.CveOcupacion.HasValue && vacante.CveOcupacion.Value > 0 ? (int)vacante.CveOcupacion.Value : 1,
                TipoEmpleoId = 1,
                TurnoId = 1,
                EscolaridadMin = vacante.CveEscolaridadMin ?? 1,
                EscolaridadMax = vacante.CveEscolaridadMax ?? 8,
                SexoId = vacante.CveSexo ?? 3,
                EstadoCivilId = 3,
                ExperienciaId = 1,
                PuestoNombre = !string.IsNullOrWhiteSpace(vacante.PuestoOfrecido) ? vacante.PuestoOfrecido.Trim() : "Vacante Disponible",
                PlazaDisponible = vacante.NoPlazas.HasValue && vacante.NoPlazas.Value > 0 ? vacante.NoPlazas.Value : 1,
                SalarioMensual = vacante.Salario ?? 0,
                HorarioDe = "09:00",
                HorarioA = "18:00",
                EdadMinima = vacante.Edad1 ?? 18,
                EdadMaxima = vacante.Edad2 ?? 65,
                DispViajar = false,
                DispResidencia = false,
                ReqPasaporte = false,
                ReCartillaMilitar = false,
                DescripcionAct = !string.IsNullOrWhiteSpace(vacante.Actividades) ? vacante.Actividades.Trim() : "Actividades del puesto",
                OtrosRequisitos = vacante.ResumenOferta,
                PrestacionesLey = true,
                OtrasPrestaciones = vacante.OtrasPrest,
                Discapacitados = !string.IsNullOrWhiteSpace(vacante.ObservacionDiscapacidad),
                TipoDiscapacidad = vacante.ObservacionDiscapacidad,
                FechaRegistro = vacante.Fecha_dt?.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ") ?? nowIso,
                FechaVigencia = vacante.Vigencia?.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ") ?? DateTime.UtcNow.AddDays(30).ToString("yyyy-MM-ddTHH:mm:ss.fffZ"),
                EstadoVacante = ((vacante.Estatus == 1 || vacante.Estatus == 8 || vacante.Estatus == null)
                    && (vacante.Vigencia == null || vacante.Vigencia.Value.Date >= DateTime.Today))
                    ? "ABIERTA"
                    : "CERRADA"
            };

            return await DespacharOutboxGenericoAsync(
                BuetTiposEvento.VACANTE_MIGRADA_DESDE_SIVILAB,
                "VACANTE",
                vacUuid,
                payload,
                vacante.CveVacante);
        }

        public async Task<BuetEnvioResultadoDto> EnviarCandidatoDirectoAlMicroservicioAsync(int cveSolicitante)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SivilabDbContext>();
            db.Database.SetCommandTimeout(90);

            var sol = await db.Solicitantes
                .Include(s => s.SolicitudHabilidades)
                .FirstOrDefaultAsync(s => s.CveSolicitante == cveSolicitante);
            if (sol == null)
            {
                return new BuetEnvioResultadoDto { Exitoso = false, StatusCode = 404, Mensaje = $"Candidato #{cveSolicitante} no encontrado." };
            }

            // Evitar re-sincronización hacia BUET de candidatos que ya provienen de BUET
            try
            {
                using var connOrig = new SqlConnection(GetConnectionString());
                await connOrig.OpenAsync();
                using var cmdOrig = connOrig.CreateCommand();
                cmdOrig.CommandText = @"
                    SELECT TOP 1 1 FROM Bue_Solicitantes_Pendientes
                    WHERE Estatus = 'Incorporado'
                      AND ((@Folio IS NOT NULL AND @Folio <> '' AND CAST(IdBue AS VARCHAR(50)) = @Folio)
                           OR (@Curp IS NOT NULL AND @Curp <> '' AND UPPER(LTRIM(RTRIM(CURP))) = UPPER(LTRIM(RTRIM(@Curp)))))";
                cmdOrig.Parameters.Add(new SqlParameter("@Folio", (object?)sol.FolioSiisne?.Trim() ?? DBNull.Value));
                cmdOrig.Parameters.Add(new SqlParameter("@Curp", (object?)sol.Curp?.Trim() ?? DBNull.Value));
                var esOrigenBuet = await cmdOrig.ExecuteScalarAsync();
                if (esOrigenBuet != null)
                {
                    return new BuetEnvioResultadoDto
                    {
                        Exitoso = false,
                        StatusCode = 409,
                        Mensaje = $"El candidato #{cveSolicitante} proviene de BUET y ya fue validado e incorporado a SIVILAB; no requiere sincronizarse nuevamente hacia BUET."
                    };
                }
            }
            catch { }

            string candUuid;
            if (!string.IsNullOrWhiteSpace(sol.NoCandidato) && Guid.TryParse(sol.NoCandidato.Trim(), out var parsedCandGuid))
            {
                candUuid = parsedCandGuid.ToString().ToLower();
            }
            else
            {
                candUuid = Guid.NewGuid().ToString().ToLower();
                sol.NoCandidato = candUuid;
                await db.SaveChangesAsync();
            }

            var habilidadesList = new List<object>();
            if (!string.IsNullOrWhiteSpace(sol.Habilidades))
            {
                habilidadesList.Add(new
                {
                    tipo = "Habilidades",
                    descripcion = sol.Habilidades.Trim(),
                    rango_experiencia = "UNO_A_2_ANOS"
                });
            }
            else if (sol.SolicitudHabilidades != null && sol.SolicitudHabilidades.Count > 0)
            {
                foreach (var h in sol.SolicitudHabilidades)
                {
                    habilidadesList.Add(new
                    {
                        tipo = "Habilidad",
                        descripcion = $"Habilidad #{h.IdHabilidad}",
                        rango_experiencia = "UNO_A_2_ANOS"
                    });
                }
            }

            var emailValid = !string.IsNullOrWhiteSpace(sol.Email) && sol.Email.Contains("@")
                ? sol.Email.Trim()
                : $"candidato.{sol.CveSolicitante}@empleos.chiapas.gob.mx";

            var nowIso = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");
            var payload = new BuetCandidatoContractPayload
            {
                Id = candUuid,
                Curp = !string.IsNullOrWhiteSpace(sol.Curp) ? sol.Curp.Trim().ToUpper() : $"TEMP{sol.CveSolicitante:D14}",
                Rfc = sol.Rfc,
                Nombre = !string.IsNullOrWhiteSpace(sol.Nombre) ? sol.Nombre.Trim() : "Candidato",
                ApellidoPaterno = !string.IsNullOrWhiteSpace(sol.Paterno) ? sol.Paterno.Trim() : "SNE",
                ApellidoMaterno = sol.Materno,
                FechaNacimiento = sol.Fechanac?.ToString("yyyy-MM-dd") ?? "1990-01-01",
                SexoId = sol.CveSexo.HasValue && sol.CveSexo.Value > 0 ? (int)sol.CveSexo.Value : 1,
                EstadoCivilId = sol.CveEdoCivil.HasValue && sol.CveEdoCivil.Value > 0 ? (int)sol.CveEdoCivil.Value : 1,
                NacionalidadId = sol.CveNacionalidad.HasValue && sol.CveNacionalidad.Value > 0 ? (int)sol.CveNacionalidad.Value : 1,
                EscolaridadId = sol.CveEscolaridad.HasValue && sol.CveEscolaridad.Value > 0 ? (int)sol.CveEscolaridad.Value : 4,
                CarreraId = sol.CveCarreras.HasValue && sol.CveCarreras.Value > 0 ? (int)sol.CveCarreras.Value : null,
                EstatusEstudioId = sol.Constancia.HasValue && sol.Constancia.Value > 0 ? sol.Constancia.Value : 1,
                LicenciaManejoId = sol.CveLicenciaManejo,
                DireccionCompleta = !string.IsNullOrWhiteSpace(sol.Direccion) ? sol.Direccion.Trim() : "Domicilio Conocido",
                Colonia = !string.IsNullOrWhiteSpace(sol.Localizacion) ? sol.Localizacion.Trim() : "Centro",
                CodigoPostal = sol.Cp.HasValue && sol.Cp.Value > 0 ? ((int)sol.Cp.Value).ToString("D5") : "29000",
                Telefono = !string.IsNullOrWhiteSpace(sol.Telefono) ? sol.Telefono.Trim() : "9610000000",
                Email = emailValid,
                ExperienciaAnios = 0,
                HabilidadesJson = habilidadesList,
                IdiomasJson = new List<object>(),
                VehiculoDisponible = false,
                DisponibilidadMovilidad = false,
                DisponibilidadRadicar = false,
                DependenciaEconomica = sol.Dependientes ?? 0,
                Discapacidad = !string.IsNullOrWhiteSpace(sol.ObservacionDiscapacidad),
                TipoDiscapacidad = sol.ObservacionDiscapacidad,
                FechaRegistro = sol.Fecha_Alta?.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ") ?? nowIso,
                FechaActualizacion = nowIso
            };

            return await DespacharOutboxGenericoAsync(
                BuetTiposEvento.CANDIDATO_MIGRADA_DESDE_SIVILAB,
                "CANDIDATO",
                candUuid,
                payload,
                sol.CveSolicitante);
        }

        public async Task<BuetEnvioResultadoDto> EnviarEstadoPostulacionAlMicroservicioAsync(
            int cveEnvio,
            string? estatusOverride = null,
            string? motivoRechazo = null)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SivilabDbContext>();
            db.Database.SetCommandTimeout(90);

            var envio = await db.EnvioSeguimientos
                .Include(e => e.Solicitante)
                .Include(e => e.Vacante)
                .FirstOrDefaultAsync(e => e.CveEnvio == cveEnvio);

            if (envio == null)
            {
                return new BuetEnvioResultadoDto { Exitoso = false, StatusCode = 404, Mensaje = $"Postulación #{cveEnvio} no encontrada." };
            }

            var postUuid = !string.IsNullOrWhiteSpace(envio.NoPostulacion) && Guid.TryParse(envio.NoPostulacion, out _)
                ? envio.NoPostulacion.Trim().ToLower()
                : Guid.NewGuid().ToString();

            var vacUuid = envio.Vacante != null && !string.IsNullOrWhiteSpace(envio.Vacante.NoVacante) && Guid.TryParse(envio.Vacante.NoVacante, out _)
                ? envio.Vacante.NoVacante.Trim().ToLower()
                : (!string.IsNullOrWhiteSpace(envio.NoVacante) && Guid.TryParse(envio.NoVacante, out _) ? envio.NoVacante.Trim().ToLower() : Guid.NewGuid().ToString());

            var candUuid = envio.Solicitante != null && !string.IsNullOrWhiteSpace(envio.Solicitante.NoCandidato) && Guid.TryParse(envio.Solicitante.NoCandidato, out _)
                ? envio.Solicitante.NoCandidato.Trim().ToLower()
                : Guid.NewGuid().ToString();

            var estatusMap = !string.IsNullOrWhiteSpace(estatusOverride)
                ? estatusOverride.Trim().ToUpper()
                : envio.Status switch
                {
                    1 => "ENVIADO",
                    2 => "ENTREVISTA",
                    3 => "RECHAZADO",
                    4 => "ACEPTADA",
                    _ => "PENDIENTE"
                };

            var payload = new BuetPostulacionContractPayload
            {
                Id = postUuid,
                VacanteId = vacUuid,
                CandidatoId = candUuid,
                FechaPostulacion = envio.FechaEnvio?.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ") ?? DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ"),
                EstatusPostulacion = estatusMap,
                OrigenPostulacion = "SIVILAB",
                MotivoRechazo = motivoRechazo
            };

            return await DespacharOutboxGenericoAsync(
                BuetTiposEvento.POSTULACION_ESTADO_ACTUALIZADO,
                "POSTULACION",
                postUuid,
                payload,
                envio.CveEnvio);
        }

        public async Task<List<BuetEventoEnviadoItemDto>> ObtenerEventosEnviadosAsync(int top = 100)
        {
            var list = new List<BuetEventoEnviadoItemDto>();
            try
            {
                var backups = await ObtenerBackupsAsync(null, top > 0 ? top : 100);
                var validadoresPorEntidad = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                foreach (var bk in backups)
                {
                    if (!bk.IdSivilab.HasValue || string.IsNullOrWhiteSpace(bk.PayloadJson)) continue;
                    try
                    {
                        using var jdoc = JsonDocument.Parse(bk.PayloadJson);
                        if (jdoc.RootElement.TryGetProperty("validadoPor", out var vp) && vp.ValueKind == JsonValueKind.String)
                        {
                            var valName = vp.GetString()?.Trim();
                            if (!string.IsNullOrWhiteSpace(valName))
                            {
                                var tipoNorm = string.Equals(bk.TipoEntidad, "SOLICITANTE", StringComparison.OrdinalIgnoreCase)
                                    ? "CANDIDATO"
                                    : (bk.TipoEntidad ?? "");
                                validadoresPorEntidad[$"{tipoNorm}:{bk.IdSivilab.Value}"] = valName;
                                validadoresPorEntidad[$"{bk.TipoEntidad}:{bk.IdSivilab.Value}"] = valName;
                            }
                        }
                    }
                    catch { }
                }

                var salientes = backups
                    .Where(b => b.Direccion == "SALIENTE"
                        && !string.IsNullOrEmpty(b.Motivo)
                        && (b.Motivo.StartsWith("Outbox ", StringComparison.OrdinalIgnoreCase)
                            || b.Motivo.StartsWith("Envío ", StringComparison.OrdinalIgnoreCase)))
                    .OrderByDescending(b => b.FechaRegistro)
                    .ToList();

                foreach (var b in salientes)
                {
                    var dto = new BuetEventoEnviadoItemDto
                    {
                        Id = b.IdBackup,
                        TipoEntidad = b.TipoEntidad,
                        IdSivilab = b.IdSivilab ?? b.IdBue,
                        FechaEnvio = b.FechaRegistro,
                        DetalleTecnico = b.DetalleTecnico,
                        PayloadJson = b.PayloadJson,
                        Estatus = "Entregado a Microservicio BUET (HTTP 201 Created)",
                        StatusCode = 201
                    };

                    if (dto.IdSivilab.HasValue)
                    {
                        var tipoLookup = string.Equals(b.TipoEntidad, "SOLICITANTE", StringComparison.OrdinalIgnoreCase)
                            ? "CANDIDATO"
                            : (b.TipoEntidad ?? "");
                        if (validadoresPorEntidad.TryGetValue($"{tipoLookup}:{dto.IdSivilab.Value}", out var valEncontrado) ||
                            validadoresPorEntidad.TryGetValue($"{b.TipoEntidad}:{dto.IdSivilab.Value}", out valEncontrado))
                        {
                            dto.ValidadoPor = valEncontrado;
                        }
                    }

                    try
                    {
                        using var doc = JsonDocument.Parse(b.PayloadJson);
                        var root = doc.RootElement;

                        if (root.TryGetProperty("correlationId", out var corrProp))
                        {
                            dto.CorrelationId = corrProp.GetString();
                        }

                        if (root.TryGetProperty("payload", out var payloadElem) && payloadElem.ValueKind == JsonValueKind.Object)
                        {
                            if (payloadElem.TryGetProperty("nombre", out var nomProp)) dto.Nombre = nomProp.GetString() ?? "";
                            else if (payloadElem.TryGetProperty("razonSocial", out var rzProp)) dto.Nombre = rzProp.GetString() ?? "";
                            else if (payloadElem.TryGetProperty("titulo", out var tiProp)) dto.Nombre = tiProp.GetString() ?? "";

                            if (payloadElem.TryGetProperty("rfc", out var rfcProp)) dto.Rfc = rfcProp.GetString();
                            else if (payloadElem.TryGetProperty("curp", out var curpProp)) dto.Rfc = curpProp.GetString();

                            if (payloadElem.TryGetProperty("id", out var idProp))
                            {
                                if (idProp.ValueKind == JsonValueKind.Number && idProp.TryGetInt32(out var parsedInt)) dto.IdSivilab = parsedInt;
                                else if (idProp.ValueKind == JsonValueKind.String && int.TryParse(idProp.GetString(), out var sInt)) dto.IdSivilab = sInt;
                            }
                        }
                        else
                        {
                            if (root.TryGetProperty("nombre", out var nP)) dto.Nombre = nP.GetString() ?? "";
                            if (root.TryGetProperty("rfc", out var rP)) dto.Rfc = rP.GetString();
                        }

                        if (string.IsNullOrWhiteSpace(dto.Nombre))
                        {
                            dto.Nombre = b.Motivo;
                        }

                        if (!string.IsNullOrWhiteSpace(b.DetalleTecnico) && b.DetalleTecnico.Contains("Evento #"))
                        {
                            var parts = b.DetalleTecnico.Split("Evento #");
                            if (parts.Length > 1) dto.RemoteId = parts[1].Trim();
                        }
                    }
                    catch
                    {
                        dto.Nombre = b.Motivo;
                    }

                    list.Add(dto);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error al obtener eventos enviados: {ex.Message}");
            }

            return list;
        }

        public async Task<bool> LimpiarEventosEnviadosAsync()
        {
            try
            {
                // 1. Limpiar en caché los backups salientes
                var cached = await ObtenerBackupsDesdeConfigAsync();
                var filtrados = cached.Where(b => b.Direccion != "SALIENTE").ToList();
                await SetConfigValueAsync("BUET_BACKUPS_CACHE", JsonSerializer.Serialize(filtrados));

                // 2. Si existe tabla de auditoría, limpiar registros salientes
                try
                {
                    using var conn = new SqlConnection(GetConnectionString());
                    await conn.OpenAsync();
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = "IF OBJECT_ID('Bue_Backups_Historial', 'U') IS NOT NULL DELETE FROM Bue_Backups_Historial WHERE Direccion = 'SALIENTE'";
                    cmd.CommandType = CommandType.Text;
                    await cmd.ExecuteNonQueryAsync();
                }
                catch { }

                // 3. Restablecer empresas de prueba para que vuelvan a estar pendientes de validar
                try
                {
                    var empresasPrueba = await _context.Empresas.Where(e => e.CveEmpresa == 115 || e.CveEmpresa == 30391).ToListAsync();
                    foreach (var emp in empresasPrueba)
                    {
                        emp.PublicarBUE = false;
                    }
                    await _context.SaveChangesAsync();
                }
                catch { }

                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error al limpiar eventos enviados: {ex.Message}");
                return false;
            }
        }

        private static bool BackupIdMatches(long storedId, long requestedId)
        {
            // DateTime.Ticks (18 dígitos) pierde precisión en JS Number (IEEE 754 float64, ±128 alrededor de 6.39e17)
            return storedId == requestedId || Math.Abs(storedId - requestedId) <= 256;
        }

        public async Task<bool> EliminarBackupAsync(long idBackup)
        {
            try
            {
                var cached = await ObtenerBackupsDesdeConfigAsync();
                var toDeleteIds = cached.Where(b => BackupIdMatches(b.IdBackup, idBackup)).Select(b => b.IdBackup).ToList();
                var filtrados = cached.Where(b => !BackupIdMatches(b.IdBackup, idBackup)).ToList();
                await SetConfigValueAsync("BUET_BACKUPS_CACHE", JsonSerializer.Serialize(filtrados));

                try
                {
                    using var conn = new SqlConnection(GetConnectionString());
                    await conn.OpenAsync();
                    var idsToDelete = toDeleteIds.Count > 0 ? toDeleteIds : new List<long> { idBackup };
                    var idsCsv = string.Join(",", idsToDelete);
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = $"IF OBJECT_ID('Bue_Backups_Historial', 'U') IS NOT NULL DELETE FROM Bue_Backups_Historial WHERE IdBackup IN ({idsCsv})";
                    await cmd.ExecuteNonQueryAsync();
                }
                catch { }

                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error al eliminar backup #{idBackup}: {ex.Message}");
                return false;
            }
        }

        public async Task<bool> EliminarEventoEnviadoAsync(long id)
        {
            return await EliminarBackupAsync(id);
        }

        public async Task<int> EliminarBackupsLoteAsync(List<long> idsBackup)
        {
            if (idsBackup == null || idsBackup.Count == 0) return 0;

            try
            {
                var cached = await ObtenerBackupsDesdeConfigAsync();
                var toDeleteIds = cached
                    .Where(b => idsBackup.Any(reqId => BackupIdMatches(b.IdBackup, reqId)))
                    .Select(b => b.IdBackup)
                    .ToList();
                var filtrados = cached
                    .Where(b => !idsBackup.Any(reqId => BackupIdMatches(b.IdBackup, reqId)))
                    .ToList();
                var eliminadosCache = cached.Count - filtrados.Count;
                await SetConfigValueAsync("BUET_BACKUPS_CACHE", JsonSerializer.Serialize(filtrados));

                int eliminadosDb = 0;
                try
                {
                    using var conn = new SqlConnection(GetConnectionString());
                    await conn.OpenAsync();
                    var idsToDelete = toDeleteIds.Count > 0 ? toDeleteIds : idsBackup;
                    var idsCsv = string.Join(",", idsToDelete.Distinct());
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = $"IF OBJECT_ID('Bue_Backups_Historial', 'U') IS NOT NULL DELETE FROM Bue_Backups_Historial WHERE IdBackup IN ({idsCsv})";
                    eliminadosDb = await cmd.ExecuteNonQueryAsync();
                }
                catch { }

                return Math.Max(eliminadosCache, Math.Max(eliminadosDb, 0));
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error al eliminar backups en lote: {ex.Message}");
                return 0;
            }
        }

        // ==========================================
        // DRENADO DE REINTENTOS VENCIDOS (ANTI-ATASCO)
        // ==========================================
        private async Task DrenarColaReintentosVencidosAsync()
        {
            var atorados = await ObtenerDatosAtoradosAsync();
            var vencidos = atorados
                .Where(a => a.ProximoReintento == null || a.ProximoReintento <= DateTime.Now)
                .ToList();

            if (vencidos.Count > 0)
            {
                foreach (var item in vencidos)
                {
                    // Si ya está en estado 'Atorado' con max reintentos, solo alertar
                    if (item.Reintentos >= item.MaxReintentos) continue;

                    // Reintentar procesarlo o reiniciarlo
                    try
                    {
                        if (item.TipoEntidad == "EMPRESA")
                        {
                            await _context.Database.ExecuteSqlRawAsync(
                                "EXEC sp_Bue_Buzon_ActualizarEstatusEmpresa @p0, @p1", item.Id, "Pendiente");
                        }
                        else if (item.TipoEntidad == "VACANTE")
                        {
                            await _context.Database.ExecuteSqlRawAsync(
                                "EXEC sp_Bue_Buzon_ActualizarEstatusVacante @p0, @p1", item.Id, "Pendiente");
                        }
                        else if (item.TipoEntidad == "SOLICITANTE")
                        {
                            await _context.Database.ExecuteSqlRawAsync(
                                "EXEC sp_Bue_Buzon_ActualizarEstatusSolicitante @p0, @p1", item.Id, "Pendiente");
                        }
                    }
                    catch { }
                }
            }
        }

        // ==========================================
        // MÉTODOS DE BACKUP HISTÓRICO & RESTAURACIÓN
        // ==========================================
        public async Task<List<BuetBackupItemDto>> ObtenerBackupsAsync(string? tipoEntidad = null, int top = 50)
        {
            var list = new List<BuetBackupItemDto>();
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_ListarBackups";
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.Add(new SqlParameter("@TipoEntidad", (object?)tipoEntidad ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@Top", top > 0 ? top : 50));

                using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    list.Add(new BuetBackupItemDto
                    {
                        IdBackup = reader.GetInt64(0),
                        TipoEntidad = reader.GetString(1),
                        IdOrigen = reader.IsDBNull(2) ? null : reader.GetInt32(2),
                        IdBue = reader.IsDBNull(3) ? null : reader.GetInt32(3),
                        IdSivilab = reader.IsDBNull(4) ? null : reader.GetInt32(4),
                        Direccion = reader.GetString(5),
                        PayloadJson = reader.GetString(6),
                        HashSha256 = reader.GetString(7),
                        EstatusSync = reader.GetString(8),
                        Motivo = reader.IsDBNull(9) ? "" : reader.GetString(9),
                        FechaRegistro = reader.GetDateTime(10),
                        DetalleTecnico = reader.IsDBNull(11) ? "" : reader.GetString(11)
                    });
                }
            }
            catch
            {
                // Fallback a caché resiliente
                list = await ObtenerBackupsDesdeConfigAsync();
                if (!string.IsNullOrWhiteSpace(tipoEntidad))
                {
                    list = list.Where(b => string.Equals(b.TipoEntidad, tipoEntidad, StringComparison.OrdinalIgnoreCase)).ToList();
                }
                list = list.Take(top).ToList();
            }

            return list;
        }

        public async Task<BuetBackupItemDto?> CrearBackupManualAsync(string motivo, string usuario)
        {
            var salud = await ObtenerEstadisticasSaludAsync();
            var snapshot = new
            {
                Fecha = DateTime.Now,
                CreadoPor = usuario,
                Motivo = motivo,
                Métricas = salud
            };

            var jsonSnapshot = JsonSerializer.Serialize(snapshot);
            var id = await CrearBackupInternoAsync(
                "SNAPSHOT_GLOBAL", 
                null, 
                null, 
                null, 
                "SISTEMA", 
                jsonSnapshot, 
                motivo ?? "Punto de Restauración Manual", 
                $"Generado por {usuario}");

            await NotificarAdministradoresAsync(
                $"💾 Backup Manual Generado: Se ha registrado un punto de control y respaldo de seguridad por '{usuario}'.",
                "/buzon-buet");

            return new BuetBackupItemDto
            {
                IdBackup = id,
                TipoEntidad = "SNAPSHOT_GLOBAL",
                Direccion = "SISTEMA",
                PayloadJson = jsonSnapshot,
                HashSha256 = CalcularSha256(jsonSnapshot),
                EstatusSync = "Respaldado",
                Motivo = motivo ?? "Punto de Restauración Manual",
                FechaRegistro = DateTime.Now,
                DetalleTecnico = $"Generado por {usuario}"
            };
        }

        public async Task<bool> RestaurarDesdeBackupAsync(long idBackup)
        {
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_RestaurarDesdeBackup";
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.Add(new SqlParameter("@IdBackup", idBackup));

                using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    var exito = reader.GetInt32(0) == 1;
                    if (exito)
                    {
                        await NotificarAdministradoresAsync(
                            $"♻️ Restauración BUET: Se restauró con éxito el registro desde el Backup #{idBackup}.",
                            "/buzon-buet");
                    }
                    return exito;
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Excepción al restaurar desde backup: {ex.Message}");
            }

            // Fallback: buscar en caché y reinyectar
            var cached = await ObtenerBackupsDesdeConfigAsync();
            var target = cached.FirstOrDefault(b => b.IdBackup == idBackup);
            if (target != null)
            {
                try
                {
                    if (target.TipoEntidad == "EMPRESA")
                    {
                        await RecibirEmpresaDirectaAsync(target.IdBue ?? 0, null, null, target.PayloadJson);
                    }
                    else if (target.TipoEntidad == "VACANTE")
                    {
                        await RecibirVacanteDirectaAsync(target.IdBue ?? 0, null, null, target.PayloadJson);
                    }
                    else if (target.TipoEntidad == "SOLICITANTE")
                    {
                        await RecibirSolicitanteDirectaAsync(target.IdBue ?? 0, null, null, target.PayloadJson);
                    }
                    target.EstatusSync = "Restaurado";
                    await SetConfigValueAsync("BUET_BACKUPS_CACHE", JsonSerializer.Serialize(cached));
                    return true;
                }
                catch { }
            }

            return false;
        }

        // ==========================================
        // GESTIÓN DE DATOS ATORADOS & REINTENTOS
        // ==========================================
        public async Task<List<BuetAtoradoItemDto>> ObtenerDatosAtoradosAsync()
        {
            var list = new List<BuetAtoradoItemDto>();
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_ObtenerAtorados";
                cmd.CommandType = CommandType.StoredProcedure;

                using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    list.Add(new BuetAtoradoItemDto
                    {
                        TipoEntidad = reader.GetString(0),
                        Id = reader.GetInt32(1),
                        IdBue = reader.GetInt32(2),
                        Referencia = reader.IsDBNull(3) ? "" : reader.GetString(3),
                        Estatus = reader.GetString(4),
                        Reintentos = reader.GetInt32(5),
                        MaxReintentos = reader.GetInt32(6),
                        UltimoError = reader.IsDBNull(7) ? "" : reader.GetString(7),
                        FechaUltimoIntento = reader.IsDBNull(8) ? null : reader.GetDateTime(8),
                        ProximoReintento = reader.IsDBNull(9) ? null : reader.GetDateTime(9),
                        FechaRecepcion = reader.IsDBNull(10) ? null : reader.GetDateTime(10),
                        JsonData = reader.GetString(11)
                    });
                }
            }
            catch
            {
                // Si el SP aún no está instalado, buscar en caché
                var cached = await GetConfigValueAsync("BUET_ATORADOS_CACHE");
                if (!string.IsNullOrWhiteSpace(cached))
                {
                    try
                    {
                        var opt = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                        list = JsonSerializer.Deserialize<List<BuetAtoradoItemDto>>(cached, opt) ?? new List<BuetAtoradoItemDto>();
                    }
                    catch { }
                }
            }

            return list;
        }

        public async Task<int> ReintentarTodosAtoradosAsync()
        {
            int total = 0;
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_ReintentarTodosAtorados";
                cmd.CommandType = CommandType.StoredProcedure;

                var res = await cmd.ExecuteScalarAsync();
                if (res != null && int.TryParse(res.ToString(), out var count))
                {
                    total = count;
                }
            }
            catch
            {
                // Limpiar caché de atorados en fallback
                await SetConfigValueAsync("BUET_ATORADOS_CACHE", "[]");
                total = 1;
            }

            // Disparar sincronización inmediata para drenar con scope seguro
            _ = Task.Run(async () =>
            {
                try
                {
                    await Task.Delay(500);
                    using var scope = _scopeFactory.CreateScope();
                    var svc = scope.ServiceProvider.GetRequiredService<IBuetIntegrationService>();
                    await svc.EjecutarCicloCompletoSyncAsync();
                }
                catch (Exception bgEx)
                {
                    Console.WriteLine($"[BuetIntegration] Aviso en reintento en background: {bgEx.Message}");
                }
            });

            await NotificarAdministradoresAsync(
                "⚡ Sincronización BUET: Se activó el reintento global de todos los registros en espera o atorados.",
                "/buzon-buet");

            return total;
        }

        public async Task<bool> RegistrarFalloYReintentoAsync(string tipoEntidad, int id, string error)
        {
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_RegistrarReintento";
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.Add(new SqlParameter("@TipoEntidad", tipoEntidad));
                cmd.Parameters.Add(new SqlParameter("@Id", id));
                cmd.Parameters.Add(new SqlParameter("@Error", error ?? "Error desconocido"));
                cmd.Parameters.Add(new SqlParameter("@MinutosSiguienteIntento", 5));

                await cmd.ExecuteNonQueryAsync();
                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error al registrar reintento: {ex.Message}");
                // Guardar en caché de fallos
                try
                {
                    var atorados = await ObtenerDatosAtoradosAsync();
                    var existing = atorados.FirstOrDefault(a => a.TipoEntidad == tipoEntidad && a.IdBue == id);
                    if (existing == null)
                    {
                        existing = new BuetAtoradoItemDto
                        {
                            TipoEntidad = tipoEntidad,
                            Id = id,
                            IdBue = id,
                            Referencia = $"Registro {tipoEntidad} #{id}",
                            Estatus = "Reintentando",
                            Reintentos = 1,
                            MaxReintentos = 5,
                            UltimoError = error,
                            FechaUltimoIntento = DateTime.Now,
                            ProximoReintento = DateTime.Now.AddMinutes(5),
                            FechaRecepcion = DateTime.Now
                        };
                        atorados.Insert(0, existing);
                    }
                    else
                    {
                        existing.Reintentos++;
                        existing.UltimoError = error;
                        existing.FechaUltimoIntento = DateTime.Now;
                        existing.ProximoReintento = DateTime.Now.AddMinutes(5);
                        if (existing.Reintentos >= existing.MaxReintentos)
                        {
                            existing.Estatus = "Atorado";
                            await NotificarAdministradoresAsync(
                                $"⚠️ Alerta Crítica: El registro {tipoEntidad} #{id} ha alcanzado el límite de reintentos y fue aislado en cuarentena de seguridad.",
                                "/buzon-buet");
                        }
                    }
                    await SetConfigValueAsync("BUET_ATORADOS_CACHE", JsonSerializer.Serialize(atorados));
                }
                catch { }

                return false;
            }
        }

        // ==========================================
        // SALUD DEL MOTOR Y NOTIFICACIONES MULTICANAL
        // ==========================================
        public async Task<BuetSaludEstadisticasDto> ObtenerEstadisticasSaludAsync()
        {
            var stats = new BuetSaludEstadisticasDto();
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_ObtenerEstadisticasSalud";
                cmd.CommandType = CommandType.StoredProcedure;

                using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    stats.TotalPendientes = reader.GetInt32(0);
                    stats.EmpresasPendientes = reader.GetInt32(1);
                    stats.VacantesPendientes = reader.GetInt32(2);
                    stats.SolicitantesPendientes = reader.GetInt32(3);
                    stats.TotalAtorados = reader.GetInt32(4);
                    stats.EmpresasAtoradas = reader.GetInt32(5);
                    stats.VacantesAtoradas = reader.GetInt32(6);
                    stats.SolicitantesAtoradas = reader.GetInt32(7);
                    stats.TotalBackups = reader.GetInt32(8);
                    stats.EstadoSalud = reader.GetString(9);
                }
            }
            catch
            {
                // Fallback cálculo en vivo
                var atorados = await ObtenerDatosAtoradosAsync();
                var backups = await ObtenerBackupsDesdeConfigAsync();

                // Contar pendientes desde los Stored Procedures existentes
                try
                {
                    using var connP = new SqlConnection(GetConnectionString());
                    await connP.OpenAsync();

                    using (var cmdEmp = connP.CreateCommand())
                    {
                        cmdEmp.CommandText = "sp_Bue_Buzon_ListarEmpresas";
                        cmdEmp.CommandType = CommandType.StoredProcedure;
                        using var r = await cmdEmp.ExecuteReaderAsync();
                        while (await r.ReadAsync()) stats.EmpresasPendientes++;
                    }

                    using (var cmdVac = connP.CreateCommand())
                    {
                        cmdVac.CommandText = "sp_Bue_Buzon_ListarVacantes";
                        cmdVac.CommandType = CommandType.StoredProcedure;
                        using var r = await cmdVac.ExecuteReaderAsync();
                        while (await r.ReadAsync()) stats.VacantesPendientes++;
                    }

                    using (var cmdSol = connP.CreateCommand())
                    {
                        cmdSol.CommandText = "sp_Bue_Buzon_ListarSolicitantes";
                        cmdSol.CommandType = CommandType.StoredProcedure;
                        using var r = await cmdSol.ExecuteReaderAsync();
                        while (await r.ReadAsync()) stats.SolicitantesPendientes++;
                    }

                    stats.TotalPendientes = stats.EmpresasPendientes + stats.VacantesPendientes + stats.SolicitantesPendientes;
                }
                catch { }

                stats.TotalAtorados = atorados.Count(a => a.Estatus == "Atorado");
                stats.ReintentosActivos = atorados.Count(a => a.Reintentos > 0 && a.Estatus != "Atorado");
                stats.TotalBackups = backups.Count;
                stats.EstadoSalud = stats.TotalAtorados > 0 ? "CRITICO" : (_autoSyncState.UltimaEjecucionExitosa ? "OPTIMO" : "PRECAUCION");
                stats.UltimaFalla = _autoSyncState.UltimaEjecucionExitosa ? null : _autoSyncState.UltimoResultado;
            }

            return stats;
        }

        public async Task NotificarAdministradoresAsync(string mensaje, string enlace = "/buzon-buet", int? cveUser = null)
        {
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_CrearNotificacion";
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.Add(new SqlParameter("@Mensaje", mensaje));
                cmd.Parameters.Add(new SqlParameter("@Enlace", (object?)enlace ?? "/buzon-buet"));
                cmd.Parameters.Add(new SqlParameter("@CveUser", (object?)cveUser ?? DBNull.Value));

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                // Fallback: Si el SP sp_Bue_Buzon_CrearNotificacion no existe aún en la BD remota,
                // insertar directamente en NotificacionConsejero para todos los administradores
                try
                {
                    using var conn = new SqlConnection(GetConnectionString());
                    await conn.OpenAsync();
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = @"
                        INSERT INTO NotificacionConsejero (CveUser, Mensaje, Fecha, Leida, Enlace)
                        SELECT u.CveUser, @Msg, GETDATE(), 0, @Lnk
                        FROM Users u
                        WHERE u.Activo = 1 AND (u.Rol IN ('Administrador', 'Consejero') OR u.tipo = 4);";

                    cmd.Parameters.Add(new SqlParameter("@Msg", mensaje));
                    cmd.Parameters.Add(new SqlParameter("@Lnk", enlace ?? "/buzon-buet"));
                    await cmd.ExecuteNonQueryAsync();
                }
                catch (Exception ex2)
                {
                    Console.WriteLine($"[BuetIntegration] Aviso al notificar administradores: {ex2.Message}");
                }
            }
        }

        public async Task NotificarOperadoresPorUbicacionAsync(
            string tipoEntidad,
            string referencia,
            string? titulo,
            string? codigoPostal,
            int? cveMunicipio,
            string enlace = "/validacion?tab=entrantes_buet")
        {
            var etiquetaTipo = tipoEntidad switch
            {
                "EMPRESA" => "Empresa",
                "VACANTE" => "Oferta",
                "CANDIDATO" or "SOLICITANTE" => "Candidato",
                "POSTULACION" => "Postulación",
                _ => tipoEntidad
            };
            var desc = !string.IsNullOrWhiteSpace(titulo) ? $"{titulo} ({referencia})" : referencia;
            var mensaje = $"📩 Nueva recepción BUET [{etiquetaTipo}]: {desc}".Trim();

            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_Buzon_NotificarPorUbicacion";
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.Add(new SqlParameter("@Mensaje", mensaje));
                cmd.Parameters.Add(new SqlParameter("@Enlace", enlace));
                cmd.Parameters.Add(new SqlParameter("@CodigoPostal", (object?)codigoPostal ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@CveMunicipio", (object?)cveMunicipio ?? DBNull.Value));
                await cmd.ExecuteNonQueryAsync();
            }
            catch
            {
                // Fallback resiliente si el SP aún no ha sido creado por el DBA
                try
                {
                    using var conn = new SqlConnection(GetConnectionString());
                    await conn.OpenAsync();

                    int? cveUnOperativa = null;
                    if (cveMunicipio.HasValue && cveMunicipio.Value > 0)
                    {
                        using var cmdMun = conn.CreateCommand();
                        cmdMun.CommandText = "SELECT TOP 1 CveUnOperativa FROM MunicipiosUnidades WHERE CveMunicipio = @Mun";
                        cmdMun.Parameters.Add(new SqlParameter("@Mun", cveMunicipio.Value));
                        var obj = await cmdMun.ExecuteScalarAsync();
                        if (obj != null && obj != DBNull.Value && int.TryParse(obj.ToString(), out var uId)) cveUnOperativa = uId;
                    }

                    if (!cveUnOperativa.HasValue && !string.IsNullOrWhiteSpace(codigoPostal))
                    {
                        using var cmdCp = conn.CreateCommand();
                        cmdCp.CommandText = @"
                            SELECT TOP 1 mu.CveUnOperativa
                            FROM CatColoniaCS c
                            INNER JOIN MunicipiosUnidades mu ON c.CveMunicipio = mu.CveMunicipio
                            WHERE LTRIM(RTRIM(c.CP)) = @Cp";
                        cmdCp.Parameters.Add(new SqlParameter("@Cp", codigoPostal.Trim()));
                        var obj = await cmdCp.ExecuteScalarAsync();
                        if (obj != null && obj != DBNull.Value && int.TryParse(obj.ToString(), out var uId)) cveUnOperativa = uId;
                    }

                    using var cmdIns = conn.CreateCommand();
                    if (cveUnOperativa.HasValue)
                    {
                        cmdIns.CommandText = @"
                            INSERT INTO NotificacionConsejero (CveUser, Mensaje, Fecha, Leida, Enlace)
                            SELECT DISTINCT u.CveUser, @Msg, GETDATE(), 0, @Lnk
                            FROM Users u
                            WHERE u.Activo = 1
                              AND (u.CveUnOperativa = @Unit OR (u.CveUnOperativa IS NULL AND (u.Rol LIKE '%Admin%' OR u.IdRol = 1)));";
                        cmdIns.Parameters.Add(new SqlParameter("@Unit", cveUnOperativa.Value));
                    }
                    else
                    {
                        cmdIns.CommandText = @"
                            INSERT INTO NotificacionConsejero (CveUser, Mensaje, Fecha, Leida, Enlace)
                            SELECT DISTINCT u.CveUser, @Msg, GETDATE(), 0, @Lnk
                            FROM Users u
                            WHERE u.Activo = 1
                              AND (u.Rol LIKE '%Admin%' OR u.Rol LIKE '%Consejero%' OR u.IdRol = 1 OR u.tipo = 4);";
                    }
                    cmdIns.Parameters.Add(new SqlParameter("@Msg", mensaje));
                    cmdIns.Parameters.Add(new SqlParameter("@Lnk", enlace));
                    await cmdIns.ExecuteNonQueryAsync();
                }
                catch (Exception ex2)
                {
                    Console.WriteLine($"[BuetIntegration] Error al notificar por ubicación: {ex2.Message}");
                }
            }
        }


        // ==========================================
        // RECEPCIÓN DIRECTA EN STAGING VÍA STORED PROCEDURES
        // ==========================================
        public async Task<int> RecibirEmpresaDirectaAsync(int idBue, string? rfc, string? razonSocial, string rawJson)
        {
            var pIdBue = new SqlParameter("@IdBue", idBue);
            var pRfc = new SqlParameter("@RFC", (object?)rfc ?? DBNull.Value);
            var pRazon = new SqlParameter("@RazonSocial", (object?)razonSocial ?? DBNull.Value);
            var pJson = new SqlParameter("@JsonData", rawJson);

            return await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_RecibirEmpresa @IdBue, @RFC, @RazonSocial, @JsonData",
                pIdBue, pRfc, pRazon, pJson);
        }

        public async Task<int> RecibirVacanteDirectaAsync(int idBue, string? titulo, int? idEmpresaSivilab, string rawJson)
        {
            var pIdBue = new SqlParameter("@IdBue", idBue);
            var pTitulo = new SqlParameter("@Titulo", (object?)titulo ?? DBNull.Value);
            var pIdEmpresa = new SqlParameter("@IdEmpresaSivilab", (object?)idEmpresaSivilab ?? DBNull.Value);
            var pJson = new SqlParameter("@JsonData", rawJson);

            return await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_RecibirVacante @IdBue, @Titulo, @IdEmpresaSivilab, @JsonData",
                pIdBue, pTitulo, pIdEmpresa, pJson);
        }

        public async Task<int> RecibirSolicitanteDirectaAsync(int idBue, string? curp, string? nombreCompleto, string rawJson)
        {
            var pIdBue = new SqlParameter("@IdBue", idBue);
            var pCurp = new SqlParameter("@CURP", (object?)curp ?? DBNull.Value);
            var pNombre = new SqlParameter("@NombreCompleto", (object?)nombreCompleto ?? DBNull.Value);
            var pJson = new SqlParameter("@JsonData", rawJson);

            return await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_RecibirSolicitante @IdBue, @CURP, @NombreCompleto, @JsonData",
                pIdBue, pCurp, pNombre, pJson);
        }

        public async Task PublicarEmpresaAsync(CatEmpresa empresa)
        {
            if (!empresa.PublicarBUE) return;
            try
            {
                var config = await ObtenerConfigInfoAsync();
                var payload = new
                {
                    IdSivilab = empresa.CveEmpresa,
                    Nombre = empresa.Nombre,
                    RFC = empresa.RFC,
                    Email = empresa.Email,
                    Telefono = empresa.Telefono
                };

                var request = new HttpRequestMessage(HttpMethod.Post, $"{config.BaseUrl}/sivilab/empresas")
                {
                    Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
                };
                if (!string.IsNullOrEmpty(config.ActiveToken))
                {
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config.ActiveToken);
                }
                await _httpClient.SendAsync(request);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Excepción al publicar Empresa: {ex.Message}");
            }
        }

        public async Task PublicarVacanteAsync(Vacante vacante)
        {
            if (!vacante.PublicarBUE) return;
            try
            {
                var config = await ObtenerConfigInfoAsync();
                var payload = new
                {
                    IdSivilab = vacante.CveVacante,
                    IdEmpresaSivilab = vacante.CveEmpresa,
                    Titulo = vacante.PuestoOfrecido,
                    Salario = vacante.Salario
                };

                var request = new HttpRequestMessage(HttpMethod.Post, $"{config.BaseUrl}/sivilab/ofertas")
                {
                    Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
                };
                if (!string.IsNullOrEmpty(config.ActiveToken))
                {
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config.ActiveToken);
                }
                await _httpClient.SendAsync(request);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Excepción al publicar Vacante: {ex.Message}");
            }
        }

        public async Task PublicarSolicitanteAsync(Solicitante solicitante)
        {
            if (!solicitante.PublicarBUE) return;
            try
            {
                var config = await ObtenerConfigInfoAsync();
                var payload = new
                {
                    IdSivilab = solicitante.CveSolicitante,
                    Curp = solicitante.Curp,
                    Nombre = solicitante.Nombre,
                    Email = solicitante.Email
                };

                var request = new HttpRequestMessage(HttpMethod.Post, $"{config.BaseUrl}/sivilab/candidatos")
                {
                    Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
                };
                if (!string.IsNullOrEmpty(config.ActiveToken))
                {
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config.ActiveToken);
                }
                await _httpClient.SendAsync(request);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Excepción al publicar Solicitante: {ex.Message}");
            }
        }

        public Task<int> RegistrarSolicitanteEnBuzonAsync(Solicitante solicitante)
            => RegistrarSolicitanteEnBuzonAsync(solicitante, null);

        public async Task<int> RegistrarSolicitanteEnBuzonAsync(Solicitante solicitante, string? validadoPor)
        {
            if (solicitante == null || !solicitante.PublicarBUE) return 0;
            try
            {
                var fullName = $"{solicitante.Nombre} {solicitante.Paterno} {solicitante.Materno}".Trim();
                var candGuid = !string.IsNullOrWhiteSpace(solicitante.NoCandidato) && Guid.TryParse(solicitante.NoCandidato, out _)
                    ? solicitante.NoCandidato.Trim().ToLower()
                    : Guid.NewGuid().ToString();
                var payload = new
                {
                    idSivilab = solicitante.CveSolicitante,
                    noCandidato = solicitante.NoCandidato ?? "",
                    guid = candGuid,
                    curp = solicitante.Curp,
                    nombre = fullName,
                    email = solicitante.Email,
                    telefono = solicitante.Telefono,
                    fechaRegistro = solicitante.Fecha_Alta ?? DateTime.Now,
                    origen = "SIVILAB_BUET",
                    validadoPor = validadoPor ?? ""
                };
                var json = JsonSerializer.Serialize(payload);

                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_RecibirSolicitante";
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@IdBue", solicitante.CveSolicitante);
                cmd.Parameters.AddWithValue("@CURP", (object?)solicitante.Curp ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@NombreCompleto", string.IsNullOrWhiteSpace(fullName) ? "Candidato SIVILAB" : fullName);
                cmd.Parameters.AddWithValue("@JsonData", json);

                var result = await cmd.ExecuteScalarAsync();
                int idBuzon = result != null && int.TryParse(result.ToString(), out var parsedId) ? parsedId : 0;

                // Auto-backup inmutable del solicitante para auditoría y resiliencia
                await CrearBackupInternoAsync(
                    "SOLICITANTE", 
                    solicitante.CveSolicitante, 
                    solicitante.CveSolicitante, 
                    solicitante.CveSolicitante, 
                    "SALIENTE", 
                    json, 
                    "Registro de Candidato para BUET", 
                    $"CURP: {solicitante.Curp}");

                return idBuzon;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error registrando solicitante en buzón: {ex.Message}");
                return 0;
            }
        }

        public Task<int> RegistrarEmpresaEnBuzonAsync(CatEmpresa empresa)
            => RegistrarEmpresaEnBuzonAsync(empresa, null);

        public async Task<int> RegistrarEmpresaEnBuzonAsync(CatEmpresa empresa, string? validadoPor)
        {
            if (empresa == null || !empresa.PublicarBUE) return 0;
            try
            {
                var empGuid = !string.IsNullOrWhiteSpace(empresa.NoEmpresa) && Guid.TryParse(empresa.NoEmpresa, out _)
                    ? empresa.NoEmpresa.Trim().ToLower()
                    : Guid.NewGuid().ToString();
                var payload = new
                {
                    idSivilab = empresa.CveEmpresa,
                    noEmpresa = empresa.NoEmpresa ?? "",
                    guid = empGuid,
                    rfc = empresa.RFC,
                    razonSocial = empresa.Nombre,
                    folioSILAP = empresa.FolioSIISNE ?? "",
                    email = empresa.Email,
                    telefono = empresa.Telefono,
                    contacto = empresa.Entrevistador ?? empresa.PSServicio ?? "",
                    cveMunicipio = empresa.CveMunicipios,
                    cveEstado = empresa.CveEstados,
                    direccion = $"{empresa.Direccion ?? ""} {empresa.NumExterior ?? ""}".Trim(),
                    cp = empresa.CodigoPostal,
                    fechaRegistro = DateTime.Now,
                    origen = "SIVILAB_VALIDACION",
                    validadoPor = validadoPor ?? ""
                };
                var json = JsonSerializer.Serialize(payload);

                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_RecibirEmpresa";
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@IdBue", empresa.CveEmpresa);
                cmd.Parameters.AddWithValue("@RFC", (object?)empresa.RFC ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@RazonSocial", string.IsNullOrWhiteSpace(empresa.Nombre) ? "Empresa SIVILAB" : empresa.Nombre);
                cmd.Parameters.AddWithValue("@JsonData", json);

                var result = await cmd.ExecuteScalarAsync();
                int idBuzon = result != null && int.TryParse(result.ToString(), out var parsedId) ? parsedId : 0;

                await CrearBackupInternoAsync(
                    "EMPRESA",
                    empresa.CveEmpresa,
                    empresa.CveEmpresa,
                    empresa.CveEmpresa,
                    "SALIENTE",
                    json,
                    "Certificación de Empresa para BUET",
                    $"RFC: {empresa.RFC}");

                return idBuzon;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error registrando empresa en buzón: {ex.Message}");
                return 0;
            }
        }

        public Task<int> RegistrarVacanteEnBuzonAsync(Vacante vacante)
            => RegistrarVacanteEnBuzonAsync(vacante, null);

        public async Task<int> RegistrarVacanteEnBuzonAsync(Vacante vacante, string? validadoPor)
        {
            if (vacante == null || !vacante.PublicarBUE) return 0;
            try
            {
                var vacGuid = !string.IsNullOrWhiteSpace(vacante.NoVacante) && Guid.TryParse(vacante.NoVacante, out _)
                    ? vacante.NoVacante.Trim().ToLower()
                    : Guid.NewGuid().ToString();
                var payload = new
                {
                    idSivilab = vacante.CveVacante,
                    noVacante = vacante.NoVacante ?? "",
                    guid = vacGuid,
                    idEmpresaSivilab = vacante.CveEmpresa,
                    folioSILAP = vacante.FolioSIISNE ?? vacante.NoVacante ?? "",
                    puesto = vacante.PuestoOfrecido,
                    salario = vacante.Salario,
                    noPlazas = vacante.NoPlazas,
                    cveOcupacion = vacante.CveOcupacion,
                    cveEscolaridadMin = vacante.CveEscolaridadMin,
                    prestaciones = vacante.PrestacionesLey == 1 ? "De Ley" : (vacante.OtrasPrest ?? "No especificadas"),
                    cveMunicipio = vacante.CveMunicipio,
                    cveEstado = vacante.CveEstado,
                    fechaRegistro = vacante.Fecha ?? DateTime.Now,
                    origen = "SIVILAB_VALIDACION",
                    validadoPor = validadoPor ?? ""
                };
                var json = JsonSerializer.Serialize(payload);

                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "sp_Bue_RecibirVacante";
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@IdBue", vacante.CveVacante);
                cmd.Parameters.AddWithValue("@Titulo", string.IsNullOrWhiteSpace(vacante.PuestoOfrecido) ? "Oferta SIVILAB" : vacante.PuestoOfrecido);
                cmd.Parameters.AddWithValue("@IdEmpresaSivilab", (object?)vacante.CveEmpresa ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@JsonData", json);

                var result = await cmd.ExecuteScalarAsync();
                int idBuzon = result != null && int.TryParse(result.ToString(), out var parsedId) ? parsedId : 0;

                await CrearBackupInternoAsync(
                    "VACANTE",
                    vacante.CveVacante,
                    vacante.CveVacante,
                    vacante.CveVacante,
                    "SALIENTE",
                    json,
                    "Certificación de Oferta para BUET",
                    $"Puesto: {vacante.PuestoOfrecido}");

                return idBuzon;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error registrando vacante en buzón: {ex.Message}");
                return 0;
            }
        }

        public async Task<BuetConnectionTestResultDto> ProbarConexionMicroservicioAsync()
        {
            var config = await ObtenerConfigInfoAsync();
            var targetUrl = config.BaseUrl.TrimEnd('/');
            var stopwatch = System.Diagnostics.Stopwatch.StartNew();
            var resultado = new BuetConnectionTestResultDto
            {
                UrlProbada = targetUrl,
                FechaPrueba = DateTime.Now
            };

            try
            {
                var request = new HttpRequestMessage(HttpMethod.Get, targetUrl);
                await ApplyMicroserviceAuthHeadersAsync(request, config.ActiveToken);

                var response = await _httpClient.SendAsync(request);
                stopwatch.Stop();
                resultado.LatenciaMs = stopwatch.ElapsedMilliseconds;
                resultado.CodigoHttp = (int)response.StatusCode;

                var content = await response.Content.ReadAsStringAsync();
                resultado.RespuestaRaw = content;

                if (response.IsSuccessStatusCode)
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = $"Conexión exitosa con el Microservicio BUET (HTTP {(int)response.StatusCode}). Latencia: {resultado.LatenciaMs} ms.";
                }
                else
                {
                    resultado.Exitoso = false;
                    resultado.Mensaje = $"El Microservicio respondió HTTP {(int)response.StatusCode} ({response.ReasonPhrase}).";
                }
            }
            catch (Exception ex)
            {
                stopwatch.Stop();
                resultado.LatenciaMs = stopwatch.ElapsedMilliseconds;
                resultado.Exitoso = false;
                resultado.CodigoHttp = 0;
                resultado.Mensaje = $"Error al conectar con el Microservicio: {ex.Message}";
            }

            return resultado;
        }

        // ==========================================
        // INCORPORACIÓN DE BUZÓN A SIVILAB
        // ==========================================
        public async Task<object> IncorporarEmpresaAsync(int idBuzon, string usuario)
        {
            using var conn = new SqlConnection(GetConnectionString());
            await conn.OpenAsync();

            int idBue = 0;
            string? rfc = null;
            string? razonSocial = null;
            string jsonData = "";

            using (var cmd = conn.CreateCommand())
            {
                cmd.CommandText = "SELECT IdBue, RFC, RazonSocial, JsonData FROM Bue_Empresas_Pendientes WHERE Id = @Id";
                cmd.Parameters.Add(new SqlParameter("@Id", idBuzon));
                using var r = await cmd.ExecuteReaderAsync();
                if (await r.ReadAsync())
                {
                    idBue = r.GetInt32(0);
                    rfc = r.IsDBNull(1) ? null : r.GetString(1);
                    razonSocial = r.IsDBNull(2) ? null : r.GetString(2);
                    jsonData = r.IsDBNull(3) ? "" : r.GetString(3);
                }
                else
                {
                    throw new KeyNotFoundException($"Registro de empresa en buzón #{idBuzon} no encontrado.");
                }
            }

            int cveEmpresa = 0;
            string noEmpresaGuid = Guid.NewGuid().ToString().ToLower();
            if (!string.IsNullOrEmpty(jsonData))
            {
                try
                {
                    using var doc = JsonDocument.Parse(jsonData);
                    var root = doc.RootElement;
                    if (root.TryGetProperty("noEmpresa", out var nProp)) noEmpresaGuid = nProp.GetString() ?? noEmpresaGuid;
                    else if (root.TryGetProperty("guid", out var gProp)) noEmpresaGuid = gProp.GetString() ?? noEmpresaGuid;
                    else if (root.TryGetProperty("entidadIdOrigen", out var eProp)) noEmpresaGuid = eProp.GetString() ?? noEmpresaGuid;
                }
                catch { }
            }

            var empresaExistente = !string.IsNullOrEmpty(rfc) 
                ? await _context.Empresas.FirstOrDefaultAsync(e => e.RFC == rfc) 
                : null;

            if (empresaExistente != null)
            {
                if (!string.IsNullOrEmpty(razonSocial)) empresaExistente.Nombre = razonSocial;
                if (string.IsNullOrEmpty(empresaExistente.FolioSIISNE)) empresaExistente.FolioSIISNE = idBue.ToString();
                if (string.IsNullOrEmpty(empresaExistente.NoEmpresa)) empresaExistente.NoEmpresa = noEmpresaGuid;
                cveEmpresa = empresaExistente.CveEmpresa;
                await _context.SaveChangesAsync();
            }
            else
            {
                var nextId = (await _context.Empresas.MaxAsync(e => (int?)e.CveEmpresa) ?? 0) + 1;
                var nueva = new CatEmpresa
                {
                    CveEmpresa = nextId,
                    Nombre = razonSocial ?? "EMPRESA BUET",
                    RFC = rfc ?? "",
                    PublicarBUE = false,
                    FolioSIISNE = idBue.ToString(),
                    NoEmpresa = noEmpresaGuid
                };
                _context.Empresas.Add(nueva);
                await _context.SaveChangesAsync();
                cveEmpresa = nextId;
            }

            // Actualizar estatus en buzón vía Stored Procedure
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusEmpresa @p0, @p1",
                idBuzon, "Incorporado");

            // Respaldar en auditoría
            await RegistrarFalloYReintentoAsync("EMPRESA", idBuzon, "Incorporada exitosamente a SIVILAB");

            return new { success = true, cveEmpresa, idBuzon, mensaje = $"Empresa #{cveEmpresa} ({razonSocial ?? rfc}) incorporada exitosamente a SIVILAB." };
        }

        public async Task<object> IncorporarVacanteAsync(int idBuzon, string usuario)
        {
            using var conn = new SqlConnection(GetConnectionString());
            await conn.OpenAsync();

            int idBue = 0;
            string? titulo = null;
            int? idEmpresa = null;
            string jsonData = "";

            using (var cmd = conn.CreateCommand())
            {
                cmd.CommandText = "SELECT IdBue, Titulo, IdEmpresaSivilab, JsonData FROM Bue_Vacantes_Pendientes WHERE Id = @Id";
                cmd.Parameters.Add(new SqlParameter("@Id", idBuzon));
                using var r = await cmd.ExecuteReaderAsync();
                if (await r.ReadAsync())
                {
                    idBue = r.GetInt32(0);
                    titulo = r.IsDBNull(1) ? null : r.GetString(1);
                    idEmpresa = r.IsDBNull(2) ? null : r.GetInt32(2);
                    jsonData = r.IsDBNull(3) ? "" : r.GetString(3);
                }
                else
                {
                    throw new KeyNotFoundException($"Registro de vacante en buzón #{idBuzon} no encontrado.");
                }
            }

            decimal salario = 0;
            int plazas = 1;
            string folio = idBue.ToString();
            string noVacanteGuid = Guid.NewGuid().ToString().ToLower();
            string? empresaUuid = null;
            int? ocupacionId = null;
            int? escolaridadId = null;
            int? edadMin = null;
            int? edadMax = null;
            string? horarioEntr = null;
            string? descripcionAct = null;
            string? otrosRequisitos = null;
            short prestacionesLey = 1;
            string? otrasPrestaciones = null;
            DateTime? vigencia = null;
            int? estadoId = null;
            int? municipioId = null;
            int? cpUbicacion = null;
            string? direccion = null;

            if (!string.IsNullOrEmpty(jsonData))
            {
                try
                {
                    using var doc = JsonDocument.Parse(jsonData);
                    var root = doc.RootElement;
                    var p = root.TryGetProperty("payload", out var payloadEl) && payloadEl.ValueKind == JsonValueKind.Object
                        ? payloadEl
                        : root;

                    string? GetStr(JsonElement el, params string[] keys)
                    {
                        foreach (var k in keys)
                        {
                            if (el.TryGetProperty(k, out var prop) && prop.ValueKind == JsonValueKind.String)
                            {
                                var val = prop.GetString()?.Trim();
                                if (!string.IsNullOrEmpty(val)) return val;
                            }
                        }
                        return null;
                    }

                    int? GetInt(JsonElement el, params string[] keys)
                    {
                        foreach (var k in keys)
                        {
                            if (el.TryGetProperty(k, out var prop))
                            {
                                if (prop.ValueKind == JsonValueKind.Number && prop.TryGetInt32(out var iv)) return iv;
                                if (prop.ValueKind == JsonValueKind.String && int.TryParse(prop.GetString(), out var sv)) return sv;
                            }
                        }
                        return null;
                    }

                    decimal? GetDec(JsonElement el, params string[] keys)
                    {
                        foreach (var k in keys)
                        {
                            if (el.TryGetProperty(k, out var prop))
                            {
                                if (prop.ValueKind == JsonValueKind.Number && prop.TryGetDecimal(out var dv)) return dv;
                                if (prop.ValueKind == JsonValueKind.String && decimal.TryParse(prop.GetString(), out var sv)) return sv;
                            }
                        }
                        return null;
                    }

                    titulo = GetStr(p, "puesto_nombre", "titulo", "puesto") ?? titulo;
                    salario = GetDec(p, "salario_mensual", "salario") ?? salario;
                    plazas = GetInt(p, "plaza_disponible", "numero_plazas", "noPlazas") ?? plazas;
                    folio = GetStr(p, "folio", "folioSIISNE") ?? folio;
                    noVacanteGuid = GetStr(p, "id", "noVacante", "guid")
                        ?? GetStr(root, "entidadIdOrigen", "noVacante", "guid")
                        ?? noVacanteGuid;
                    empresaUuid = GetStr(p, "empresa_id", "empresaId");
                    ocupacionId = GetInt(p, "ocupacion_id", "cveOcupacion");
                    escolaridadId = GetInt(p, "escolaridad_id", "cveEscolaridad");
                    edadMin = GetInt(p, "edad_minima", "edadMin");
                    edadMax = GetInt(p, "edad_maxima", "edadMax");
                    var hDe = GetStr(p, "horario_de");
                    var hA = GetStr(p, "horario_a");
                    if (!string.IsNullOrEmpty(hDe) || !string.IsNullOrEmpty(hA))
                        horarioEntr = $"{hDe ?? "09:00"} - {hA ?? "18:00"}";
                    descripcionAct = GetStr(p, "descripcion_act", "descripcion");
                    otrosRequisitos = GetStr(p, "otros_requisitos", "habilidades");
                    if (p.TryGetProperty("prestaciones_ley", out var plProp))
                    {
                        if (plProp.ValueKind == JsonValueKind.False) prestacionesLey = 0;
                        else if (plProp.ValueKind == JsonValueKind.True) prestacionesLey = 1;
                    }
                    otrasPrestaciones = GetStr(p, "otras_prestaciones");
                    var vigStr = GetStr(p, "fecha_vigencia", "vigencia");
                    if (!string.IsNullOrEmpty(vigStr) && DateTime.TryParse(vigStr, out var vigDt)) vigencia = vigDt;
                    estadoId = GetInt(p, "estado_id", "cveEstado");
                    municipioId = GetInt(p, "municipio_id", "cveMunicipio");
                    cpUbicacion = GetInt(p, "codigo_postal", "cp");
                    direccion = GetStr(p, "direccion", "calle");
                }
                catch { }
            }

            if ((idEmpresa == null || idEmpresa <= 0) && !string.IsNullOrWhiteSpace(empresaUuid))
            {
                var empNorm = empresaUuid.Trim().ToLower();
                var empMatch = await _context.Empresas
                    .AsNoTracking()
                    .FirstOrDefaultAsync(e => e.NoEmpresa != null && e.NoEmpresa.ToLower() == empNorm);
                if (empMatch != null)
                {
                    idEmpresa = empMatch.CveEmpresa;
                }
            }

            var nuevaVac = new Vacante
            {
                NoVacante = noVacanteGuid,
                PuestoOfrecido = titulo ?? "OFERTA LABORAL BUET",
                Salario = salario,
                NoPlazas = plazas > 0 ? plazas : 1,
                Estatus = 8, // Verificada con Sello Oficial
                PublicarBUE = false,
                CveEmpresa = idEmpresa,
                CveOcupacion = ocupacionId,
                CveEscolaridadMin = escolaridadId,
                CveEscolaridadMax = escolaridadId,
                Edad1 = edadMin,
                Edad2 = edadMax,
                HorarioEntr = horarioEntr,
                Actividades = descripcionAct,
                ResumenOferta = descripcionAct,
                Habilidades = otrosRequisitos,
                Observaciones = otrosRequisitos,
                OtrasPrest = otrasPrestaciones,
                Vigencia = vigencia,
                CveEstado = estadoId,
                CveMunicipio = municipioId,
                CPUbicacion = cpUbicacion,
                DirUbicacion = direccion,
                Fecha = DateTime.Now,
                FolioSIISNE = folio,
                PrestacionesLey = prestacionesLey
            };
            _context.Vacantes.Add(nuevaVac);
            await _context.SaveChangesAsync();
            var cveVacante = nuevaVac.CveVacante;

            // Actualizar estatus en buzón vía Stored Procedure
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusVacante @p0, @p1",
                idBuzon, "Incorporado");

            return new { success = true, cveVacante, idBuzon, mensaje = $"Oferta #{cveVacante} ({titulo}) incorporada exitosamente con Sello Oficial BUET." };
        }

        public async Task<object> IncorporarSolicitanteAsync(int idBuzon, string usuario)
        {
            using var conn = new SqlConnection(GetConnectionString());
            await conn.OpenAsync();

            int idBue = 0;
            string? curp = null;
            string? nombreCompleto = null;
            string jsonData = "";

            using (var cmd = conn.CreateCommand())
            {
                cmd.CommandText = "SELECT IdBue, CURP, NombreCompleto, JsonData FROM Bue_Solicitantes_Pendientes WHERE Id = @Id";
                cmd.Parameters.Add(new SqlParameter("@Id", idBuzon));
                using var r = await cmd.ExecuteReaderAsync();
                if (await r.ReadAsync())
                {
                    idBue = r.GetInt32(0);
                    curp = r.IsDBNull(1) ? null : r.GetString(1);
                    nombreCompleto = r.IsDBNull(2) ? null : r.GetString(2);
                    jsonData = r.IsDBNull(3) ? "" : r.GetString(3);
                }
                else
                {
                    throw new KeyNotFoundException($"Registro de solicitante en buzón #{idBuzon} no encontrado.");
                }
            }

            int cveSolicitante = 0;
            string noCandidatoGuid = Guid.NewGuid().ToString().ToLower();

            string? jsonCurp = null;
            string? rfc = null;
            string nombre = nombreCompleto ?? "CANDIDATO BUET";
            string paterno = "";
            string materno = "";
            string? email = null;
            string? telefono = null;
            DateTime? fechaNac = null;
            decimal? edad = null;
            decimal? cveSexo = null;
            decimal? cveEdoCivil = null;
            decimal? cveNacionalidad = null;
            decimal? cveEscolaridad = null;
            short? constancia = null;
            decimal? cp = null;
            string? direccion = null;
            string? colonia = null;
            int? dependientes = null;
            string? habilidadesTexto = null;
            string? obsDiscapacidad = null;
            DateTime? fechaRegistro = null;

            if (!string.IsNullOrEmpty(jsonData))
            {
                try
                {
                    using var doc = JsonDocument.Parse(jsonData);
                    var root = doc.RootElement;
                    var p = root.TryGetProperty("payload", out var payloadEl) && payloadEl.ValueKind == JsonValueKind.Object
                        ? payloadEl
                        : root;

                    string? GetStr(JsonElement el, params string[] keys)
                    {
                        foreach (var k in keys)
                        {
                            if (el.TryGetProperty(k, out var prop) && prop.ValueKind == JsonValueKind.String)
                            {
                                var val = prop.GetString()?.Trim();
                                if (!string.IsNullOrEmpty(val)) return val;
                            }
                        }
                        return null;
                    }

                    int? GetInt(JsonElement el, params string[] keys)
                    {
                        foreach (var k in keys)
                        {
                            if (el.TryGetProperty(k, out var prop))
                            {
                                if (prop.ValueKind == JsonValueKind.Number && prop.TryGetInt32(out var iv)) return iv;
                                if (prop.ValueKind == JsonValueKind.String && int.TryParse(prop.GetString(), out var sv)) return sv;
                            }
                        }
                        return null;
                    }

                    bool? GetBool(JsonElement el, params string[] keys)
                    {
                        foreach (var k in keys)
                        {
                            if (el.TryGetProperty(k, out var prop))
                            {
                                if (prop.ValueKind == JsonValueKind.True) return true;
                                if (prop.ValueKind == JsonValueKind.False) return false;
                            }
                        }
                        return null;
                    }

                    noCandidatoGuid = GetStr(p, "id", "noCandidato", "guid")
                        ?? GetStr(root, "entidadIdOrigen", "noCandidato", "guid")
                        ?? noCandidatoGuid;

                    jsonCurp = GetStr(p, "curp");
                    if (!string.IsNullOrWhiteSpace(jsonCurp)) curp = jsonCurp;

                    rfc = GetStr(p, "rfc");
                    nombre = GetStr(p, "nombre") ?? nombre;
                    paterno = GetStr(p, "apellido_paterno", "paterno") ?? "";
                    materno = GetStr(p, "apellido_materno", "materno") ?? "";
                    email = GetStr(p, "email");
                    telefono = GetStr(p, "telefono");
                    direccion = GetStr(p, "direccion_completa", "direccion");
                    colonia = GetStr(p, "colonia");

                    var cpStr = GetStr(p, "codigo_postal", "cp");
                    if (!string.IsNullOrWhiteSpace(cpStr) && decimal.TryParse(cpStr, out var cpDec)) cp = cpDec;

                    var fnStr = GetStr(p, "fecha_nacimiento");
                    if (!string.IsNullOrWhiteSpace(fnStr) && DateTime.TryParse(fnStr, out var fnDt))
                    {
                        fechaNac = fnDt;
                        var today = DateTime.Today;
                        var calcAge = today.Year - fnDt.Year;
                        if (fnDt.Date > today.AddYears(-calcAge)) calcAge--;
                        if (calcAge >= 0 && calcAge < 120) edad = calcAge;
                    }

                    var frStr = GetStr(p, "fecha_registro");
                    if (!string.IsNullOrWhiteSpace(frStr) && DateTime.TryParse(frStr, out var frDt)) fechaRegistro = frDt;

                    cveSexo = GetInt(p, "sexo_id", "cveSexo");
                    cveEdoCivil = GetInt(p, "estado_civil_id", "cveEdoCivil");
                    cveNacionalidad = GetInt(p, "nacionalidad_id", "cveNacionalidad");
                    cveEscolaridad = GetInt(p, "escolaridad_id", "cveEscolaridad");
                    var estEstudio = GetInt(p, "estatus_estudio_id");
                    if (estEstudio.HasValue) constancia = (short)estEstudio.Value;
                    dependientes = GetInt(p, "dependencia_economica", "dependientes");

                    var disc = GetBool(p, "discapacidad");
                    if (disc == true)
                    {
                        obsDiscapacidad = GetStr(p, "tipo_discapacidad") ?? "Discapacidad reportada desde BUET";
                    }

                    var partesHab = new List<string>();
                    var expAnios = GetInt(p, "experiencia_años", "experiencia_anios");
                    if (expAnios.HasValue) partesHab.Add($"Experiencia: {expAnios.Value} año(s)");

                    if (p.TryGetProperty("habilidades_json", out var habArr) && habArr.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var h in habArr.EnumerateArray())
                        {
                            var tipoHab = GetStr(h, "tipo", "area_tecnica", "nombre");
                            var descHab = GetStr(h, "descripcion");
                            var rangoHab = GetStr(h, "rango_experiencia", "nivel");
                            var itemTxt = string.Join(" - ", new[] { tipoHab, descHab, rangoHab }.Where(x => !string.IsNullOrWhiteSpace(x)));
                            if (!string.IsNullOrWhiteSpace(itemTxt)) partesHab.Add(itemTxt);
                        }
                    }

                    if (p.TryGetProperty("idiomas_json", out var idiArr) && idiArr.ValueKind == JsonValueKind.Array)
                    {
                        var idiomasList = new List<string>();
                        foreach (var idItem in idiArr.EnumerateArray())
                        {
                            var idi = GetStr(idItem, "idioma");
                            var niv = GetStr(idItem, "nivel");
                            if (!string.IsNullOrWhiteSpace(idi))
                                idiomasList.Add(!string.IsNullOrWhiteSpace(niv) ? $"{idi} ({niv})" : idi);
                        }
                        if (idiomasList.Count > 0) partesHab.Add($"Idiomas: {string.Join(", ", idiomasList)}");
                    }

                    if (partesHab.Count > 0)
                    {
                        habilidadesTexto = string.Join(" | ", partesHab);
                    }
                }
                catch { }
            }

            var solExistente = await _context.Solicitantes.FirstOrDefaultAsync(s =>
                (!string.IsNullOrEmpty(noCandidatoGuid) && s.NoCandidato == noCandidatoGuid) ||
                (!string.IsNullOrEmpty(curp) && s.Curp == curp));

            if (solExistente != null)
            {
                solExistente.Estatus = "A";
                if (!string.IsNullOrWhiteSpace(jsonCurp)) solExistente.Curp = jsonCurp.Length <= 50 ? jsonCurp : jsonCurp[..50];
                if (string.IsNullOrEmpty(solExistente.FolioSiisne)) solExistente.FolioSiisne = idBue.ToString();
                if (string.IsNullOrEmpty(solExistente.NoCandidato)) solExistente.NoCandidato = noCandidatoGuid;
                if (!string.IsNullOrWhiteSpace(rfc)) solExistente.Rfc = rfc;
                if (!string.IsNullOrWhiteSpace(nombre) && nombre != "CANDIDATO BUET") solExistente.Nombre = nombre;
                if (!string.IsNullOrWhiteSpace(paterno)) solExistente.Paterno = paterno;
                if (!string.IsNullOrWhiteSpace(materno)) solExistente.Materno = materno;
                if (!string.IsNullOrWhiteSpace(email)) solExistente.Email = email;
                if (!string.IsNullOrWhiteSpace(telefono)) solExistente.Telefono = telefono;
                if (fechaNac.HasValue) solExistente.Fechanac = fechaNac;
                if (edad.HasValue) solExistente.Edad = edad;
                if (cveSexo.HasValue) solExistente.CveSexo = cveSexo;
                if (cveEdoCivil.HasValue) solExistente.CveEdoCivil = cveEdoCivil;
                if (cveNacionalidad.HasValue) solExistente.CveNacionalidad = cveNacionalidad;
                if (cveEscolaridad.HasValue) solExistente.CveEscolaridad = cveEscolaridad;
                if (constancia.HasValue) solExistente.Constancia = constancia;
                if (cp.HasValue) solExistente.Cp = cp;
                if (!string.IsNullOrWhiteSpace(direccion)) solExistente.Direccion = direccion;
                if (!string.IsNullOrWhiteSpace(colonia)) solExistente.Localizacion = colonia;
                if (dependientes.HasValue) solExistente.Dependientes = dependientes;
                if (!string.IsNullOrWhiteSpace(habilidadesTexto)) solExistente.Habilidades = habilidadesTexto;
                if (!string.IsNullOrWhiteSpace(obsDiscapacidad)) solExistente.ObservacionDiscapacidad = obsDiscapacidad;

                cveSolicitante = solExistente.CveSolicitante;
                await _context.SaveChangesAsync();
            }
            else
            {
                string? Trunc(string? v, int max) => string.IsNullOrEmpty(v) ? v : (v.Length <= max ? v : v[..max]);

                var nuevoSol = new Solicitante
                {
                    Curp = Trunc(curp ?? "", 50),
                    Rfc = Trunc(rfc, 15),
                    Nombre = Trunc(nombre, 50),
                    Paterno = Trunc(paterno, 50),
                    Materno = Trunc(materno, 50),
                    Email = Trunc(email, 50),
                    Telefono = Trunc(telefono, 50),
                    Fechanac = fechaNac,
                    Edad = edad,
                    CveSexo = cveSexo,
                    CveEdoCivil = cveEdoCivil,
                    CveNacionalidad = cveNacionalidad,
                    CveEscolaridad = cveEscolaridad,
                    Constancia = constancia,
                    Cp = cp,
                    Direccion = Trunc(direccion, 100),
                    Localizacion = Trunc(colonia, 100),
                    Dependientes = dependientes,
                    Habilidades = habilidadesTexto,
                    ObservacionDiscapacidad = obsDiscapacidad,
                    Estatus = "A",
                    PublicarBUE = false,
                    FolioSiisne = Trunc(idBue.ToString(), 50),
                    NoCandidato = Trunc(noCandidatoGuid, 50),
                    Fecha_Alta = fechaRegistro ?? DateTime.Today
                };
                _context.Solicitantes.Add(nuevoSol);
                await _context.SaveChangesAsync();
                cveSolicitante = nuevoSol.CveSolicitante;
            }

            // Actualizar estatus en buzón vía Stored Procedure (incluyendo duplicados pendientes del mismo IdBue)
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Bue_Buzon_ActualizarEstatusSolicitante @p0, @p1",
                idBuzon, "Incorporado");

            if (idBue > 0)
            {
                var duplicadosIds = new List<int>();
                using (var cmdDup = conn.CreateCommand())
                {
                    cmdDup.CommandText = "SELECT Id FROM Bue_Solicitantes_Pendientes WHERE IdBue = @IdBue AND Id <> @Id AND Estatus = 'Pendiente'";
                    cmdDup.Parameters.Add(new SqlParameter("@IdBue", idBue));
                    cmdDup.Parameters.Add(new SqlParameter("@Id", idBuzon));
                    using var rDup = await cmdDup.ExecuteReaderAsync();
                    while (await rDup.ReadAsync())
                    {
                        duplicadosIds.Add(rDup.GetInt32(0));
                    }
                }

                foreach (var dupId in duplicadosIds)
                {
                    await _context.Database.ExecuteSqlRawAsync(
                        "EXEC sp_Bue_Buzon_ActualizarEstatusSolicitante @p0, @p1",
                        dupId, "Incorporado");
                }
            }

            return new { success = true, cveSolicitante, idBuzon, mensaje = $"Candidato #{cveSolicitante} ({nombreCompleto ?? curp}) incorporado exitosamente a SIVILAB." };
        }

        public async Task<(bool Incorporado, int? CveEnvio, string? MotivoPendiente)> IntentarIncorporarPostulacionAutomaticaAsync(
            int idBuzon,
            string? idPostulacionBuet,
            string? vacanteIdBuet,
            string? candidatoIdBuet,
            string usuario = "BUET_AUTO")
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SivilabDbContext>();
            db.Database.SetCommandTimeout(90);

            var vacUuid = vacanteIdBuet?.Trim();
            var candUuid = candidatoIdBuet?.Trim();

            var vac = !string.IsNullOrWhiteSpace(vacUuid)
                ? await db.Vacantes.AsNoTracking().FirstOrDefaultAsync(v => v.NoVacante == vacUuid)
                : null;
            var sol = !string.IsNullOrWhiteSpace(candUuid)
                ? await db.Solicitantes.AsNoTracking().FirstOrDefaultAsync(s => s.NoCandidato == candUuid)
                : null;

            if (vac == null || sol == null)
            {
                var faltantes = new List<string>();
                if (vac == null) faltantes.Add($"NoVacante '{vacUuid ?? "N/A"}' no existe en SIVILAB");
                if (sol == null) faltantes.Add($"NoCandidato '{candUuid ?? "N/A"}' no existe en SIVILAB");
                return (false, null, string.Join(" y ", faltantes));
            }

            var postUuid = !string.IsNullOrWhiteSpace(idPostulacionBuet) ? idPostulacionBuet.Trim() : Guid.NewGuid().ToString();
            var existente = await db.EnvioSeguimientos.FirstOrDefaultAsync(e =>
                (!string.IsNullOrEmpty(postUuid) && e.NoPostulacion == postUuid) ||
                (e.CveVacante == vac.CveVacante && e.CveSolicitante == sol.CveSolicitante));

            int cveEnvio;
            if (existente != null)
            {
                cveEnvio = existente.CveEnvio;
            }
            else
            {
                string? Trunc(string? v, int max) => string.IsNullOrEmpty(v) ? v : (v.Length <= max ? v : v[..max]);
                var nuevoEnvio = new EnvioSeguimiento
                {
                    CveSolicitante = sol.CveSolicitante,
                    CveVacante = vac.CveVacante,
                    NoVacante = Trunc(vac.NoVacante, 10),
                    NoPostulacion = Trunc(postUuid, 50),
                    FechaEnvio = DateTime.Today,
                    HoraEnvio = DateTime.Now.ToString("HH:mm"),
                    Status = 1,
                    Observacion = "Postulación incorporada automáticamente desde BUET",
                    CveConsejeroEnvio = "BUET"
                };
                db.EnvioSeguimientos.Add(nuevoEnvio);
                await db.SaveChangesAsync();
                cveEnvio = nuevoEnvio.CveEnvio;
            }

            if (idBuzon > 0)
            {
                try
                {
                    await _context.Database.ExecuteSqlRawAsync(
                        "EXEC sp_Bue_Buzon_ActualizarEstatusPostulacion @p0, @p1, @p2",
                        idBuzon, "Incorporado", usuario);
                }
                catch
                {
                    using var conn = new SqlConnection(GetConnectionString());
                    await conn.OpenAsync();
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = "UPDATE BuzonBuetPostulaciones SET Estado = 'Incorporado', ProcesadoPor = @U, FechaProcesamiento = GETDATE() WHERE IdBuzon = @Id";
                    cmd.Parameters.Add(new SqlParameter("@U", usuario));
                    cmd.Parameters.Add(new SqlParameter("@Id", idBuzon));
                    await cmd.ExecuteNonQueryAsync();
                }
            }

            return (true, cveEnvio, null);
        }

        public async Task<object> IncorporarPostulacionAsync(int idBuzon, string usuario)
        {
            string? idPost = null, vacId = null, candId = null;
            using (var conn = new SqlConnection(GetConnectionString()))
            {
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = "SELECT TOP 1 IdPostulacionBuet, VacanteIdBuet, CandidatoIdBuet FROM BuzonBuetPostulaciones WHERE IdBuzon = @Id";
                cmd.Parameters.Add(new SqlParameter("@Id", idBuzon));
                using var r = await cmd.ExecuteReaderAsync();
                if (await r.ReadAsync())
                {
                    idPost = r["IdPostulacionBuet"]?.ToString();
                    vacId = r["VacanteIdBuet"]?.ToString();
                    candId = r["CandidatoIdBuet"]?.ToString();
                }
            }

            var (ok, cveEnvio, motivo) = await IntentarIncorporarPostulacionAutomaticaAsync(idBuzon, idPost, vacId, candId, usuario);
            if (!ok)
            {
                throw new InvalidOperationException($"No se pudo incorporar la postulación #{idBuzon}: {motivo}. Incorpore primero la oferta y/o el candidato en SIVILAB.");
            }

            return new { success = true, cveEnvio, idBuzon, mensaje = $"Postulación #{idBuzon} vinculada a EnvioSeguimiento #{cveEnvio} e incorporada exitosamente." };
        }

        public async Task<SivilabValidacionResponseDto> EmitirRespuestaValidacionAsync(
            string tipo,
            int idBuzon,
            string estadoValidacion,
            string? entidadIdSivilab = null,
            string? motivoRechazo = null)
        {
            var tipoNorm = (tipo ?? "").Trim().ToUpperInvariant();
            if (tipoNorm == "SOLICITANTE") tipoNorm = "CANDIDATO";

            var estadoNorm = (estadoValidacion ?? BuetEstadosValidacion.APROBADA).Trim().ToUpperInvariant();
            var estadosValidos = new HashSet<string>
            {
                BuetEstadosValidacion.PENDIENTE,
                BuetEstadosValidacion.EN_REVISION,
                BuetEstadosValidacion.INFO_REQUERIDA,
                BuetEstadosValidacion.APROBADA,
                BuetEstadosValidacion.RECHAZADA,
                BuetEstadosValidacion.VETADA
            };
            if (!estadosValidos.Contains(estadoNorm)) estadoNorm = BuetEstadosValidacion.APROBADA;

            string? correlationId = null;
            string? entidadIdOrigen = null;
            string? rawJson = null;

            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();

                if (tipoNorm == "POSTULACION")
                {
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = "SELECT TOP 1 CorrelationId, IdPostulacionBuet, RawJson FROM BuzonBuetPostulaciones WHERE IdBuzon = @Id";
                    cmd.Parameters.Add(new SqlParameter("@Id", idBuzon));
                    using var r = await cmd.ExecuteReaderAsync();
                    if (await r.ReadAsync())
                    {
                        correlationId = r["CorrelationId"]?.ToString();
                        entidadIdOrigen = r["IdPostulacionBuet"]?.ToString();
                        rawJson = r["RawJson"]?.ToString();
                    }
                }
                else
                {
                    var tabla = tipoNorm switch
                    {
                        "EMPRESA" => "Bue_Empresas_Pendientes",
                        "VACANTE" => "Bue_Vacantes_Pendientes",
                        _ => "Bue_Solicitantes_Pendientes"
                    };
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = $"SELECT TOP 1 JsonData, CAST(IdBue AS VARCHAR(50)) AS IdBueStr FROM {tabla} WHERE Id = @Id";
                    cmd.Parameters.Add(new SqlParameter("@Id", idBuzon));
                    using var r = await cmd.ExecuteReaderAsync();
                    if (await r.ReadAsync())
                    {
                        rawJson = r["JsonData"]?.ToString();
                        entidadIdOrigen = r["IdBueStr"]?.ToString();
                    }
                }

                if (!string.IsNullOrWhiteSpace(rawJson))
                {
                    try
                    {
                        using var doc = JsonDocument.Parse(rawJson);
                        if (string.IsNullOrWhiteSpace(correlationId) && doc.RootElement.TryGetProperty("correlationId", out var cProp))
                            correlationId = cProp.GetString();
                        if (doc.RootElement.TryGetProperty("entidadIdOrigen", out var eoProp) && eoProp.ValueKind == JsonValueKind.String)
                            entidadIdOrigen = eoProp.GetString();
                        else if (doc.RootElement.TryGetProperty("id", out var idProp) && idProp.ValueKind == JsonValueKind.String)
                            entidadIdOrigen = idProp.GetString();
                        else if (doc.RootElement.TryGetProperty("payload", out var pObj) && pObj.ValueKind == JsonValueKind.Object && pObj.TryGetProperty("id", out var pIdProp) && pIdProp.ValueKind == JsonValueKind.String)
                            entidadIdOrigen = pIdProp.GetString();
                    }
                    catch { }
                }

                if (string.IsNullOrWhiteSpace(correlationId))
                {
                    using var cmdCorr = conn.CreateCommand();
                    cmdCorr.CommandText = @"
                        IF OBJECT_ID('BuetIdempotencyLog', 'U') IS NOT NULL
                        SELECT TOP 1 CorrelationId FROM BuetIdempotencyLog
                        WHERE (@Orig IS NOT NULL AND EntidadIdOrigen = @Orig)
                           OR (@IdBuz > 0 AND IdBuzon = @IdBuz AND TipoEntidad = @Tipo)
                        ORDER BY Id DESC";
                    cmdCorr.Parameters.Add(new SqlParameter("@Orig", (object?)entidadIdOrigen ?? DBNull.Value));
                    cmdCorr.Parameters.Add(new SqlParameter("@IdBuz", idBuzon));
                    cmdCorr.Parameters.Add(new SqlParameter("@Tipo", tipoNorm));
                    var corrScalar = await cmdCorr.ExecuteScalarAsync();
                    if (corrScalar != null && corrScalar != DBNull.Value)
                        correlationId = corrScalar.ToString();
                }
            }
            catch { }

            if (string.IsNullOrWhiteSpace(correlationId))
            {
                correlationId = Guid.NewGuid().ToString();
            }

            var resolvedSivilabId = !string.IsNullOrWhiteSpace(entidadIdSivilab)
                ? entidadIdSivilab
                : $"SIV-{tipoNorm[..Math.Min(3, tipoNorm.Length)]}-{idBuzon}";

            var responseDto = new SivilabValidacionResponseDto
            {
                CorrelationId = correlationId,
                EstadoValidacion = estadoNorm,
                EntidadIdSivilab = resolvedSivilabId,
                MotivoRechazo = string.IsNullOrWhiteSpace(motivoRechazo) ? null : motivoRechazo.Trim()
            };

            // Actualizar log de idempotencia si existe
            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = @"
                    IF OBJECT_ID('BuetIdempotencyLog', 'U') IS NOT NULL
                    UPDATE BuetIdempotencyLog
                    SET EstadoValidacion = @Est, EntidadIdSivilab = @SivId, MotivoRechazo = @Motivo
                    WHERE CorrelationId = @Corr";
                cmd.Parameters.Add(new SqlParameter("@Est", responseDto.EstadoValidacion));
                cmd.Parameters.Add(new SqlParameter("@SivId", (object?)responseDto.EntidadIdSivilab ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@Motivo", (object?)responseDto.MotivoRechazo ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@Corr", responseDto.CorrelationId));
                await cmd.ExecuteNonQueryAsync();
            }
            catch { }

            // Despachar respuesta hacia el Microservicio (best-effort sin bloquear la UI local)
            try
            {
                var tipoEvento = tipoNorm == "POSTULACION"
                    ? BuetTiposEvento.POSTULACION_ESTADO_ACTUALIZADO
                    : BuetTiposEvento.VALIDACION_RESPUESTA_SIVILAB;

                object outboxPayload = new
                {
                    entidadIdBuet = entidadIdOrigen ?? resolvedSivilabId,
                    entidadIdSivilab = resolvedSivilabId,
                    estadoValidacion = estadoNorm,
                    motivoRechazo = responseDto.MotivoRechazo
                };
                if (tipoNorm == "POSTULACION" && !string.IsNullOrWhiteSpace(rawJson))
                {
                    try
                    {
                        using var pDoc = JsonDocument.Parse(rawJson);
                        var pr = pDoc.RootElement;
                        var postId = pr.TryGetProperty("id", out var pid) ? (pid.GetString() ?? entidadIdOrigen ?? resolvedSivilabId) : (entidadIdOrigen ?? resolvedSivilabId);
                        var vacId = pr.TryGetProperty("vacante_id", out var vid) ? (vid.GetString() ?? "") : "";
                        var candId = pr.TryGetProperty("candidato_id", out var cid) ? (cid.GetString() ?? "") : "";
                        var fechaPost = pr.TryGetProperty("fecha_postulacion", out var fp) && !string.IsNullOrWhiteSpace(fp.GetString())
                            ? fp.GetString()!
                            : DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");
                        var origPost = pr.TryGetProperty("origen_postulacion", out var op) ? (op.GetString() ?? "BUET") : "BUET";
                        var estatusPost = estadoNorm switch
                        {
                            BuetEstadosValidacion.APROBADA => "ACEPTADA",
                            BuetEstadosValidacion.RECHAZADA or BuetEstadosValidacion.VETADA => "RECHAZADO",
                            BuetEstadosValidacion.EN_REVISION => "REVISION",
                            _ => "PENDIENTE"
                        };

                        outboxPayload = new BuetPostulacionContractPayload
                        {
                            Id = postId,
                            VacanteId = vacId,
                            CandidatoId = candId,
                            FechaPostulacion = fechaPost,
                            EstatusPostulacion = estatusPost,
                            OrigenPostulacion = origPost,
                            MotivoRechazo = responseDto.MotivoRechazo
                        };
                    }
                    catch { }
                }

                await DespacharOutboxGenericoAsync(
                    tipoEvento,
                    tipoNorm,
                    entidadIdOrigen ?? resolvedSivilabId,
                    outboxPayload,
                    idBuzon,
                    correlationId);
            }
            catch { }

            return responseDto;
        }

        public async Task<SivilabValidacionResponseDto> ProcesarRespuestaValidacionAsync(
            string correlationId,
            string tipoEntidad,
            string? entidadIdBuet,
            string? entidadIdSivilab,
            string estadoValidacion,
            string? motivoRechazo,
            string rawJson)
        {
            var tipoNorm = (tipoEntidad ?? "EMPRESA").Trim().ToUpperInvariant();
            if (tipoNorm == "SOLICITANTE") tipoNorm = "CANDIDATO";

            var estadoNorm = (estadoValidacion ?? BuetEstadosValidacion.APROBADA).Trim().ToUpperInvariant();
            var motivoClean = string.IsNullOrWhiteSpace(motivoRechazo) ? null : motivoRechazo.Trim();

            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SivilabDbContext>();
            db.Database.SetCommandTimeout(90);

            int? idNumerico = null;
            if (!string.IsNullOrWhiteSpace(entidadIdSivilab))
            {
                var lastPart = entidadIdSivilab.Split('-').LastOrDefault();
                if (int.TryParse(lastPart, out var parsed)) idNumerico = parsed;
            }

            try
            {
                bool? nuevoPublicarBue = estadoNorm switch
                {
                    "APROBADA" or "VALIDADA_FEDERAL" or "ACEPTADA" => true,
                    "RECHAZADA" or "RECHAZADO" or "VETADA" => false,
                    _ => null
                };

                if (tipoNorm == "EMPRESA")
                {
                    var emp = await db.Empresas.FirstOrDefaultAsync(e =>
                        (!string.IsNullOrEmpty(entidadIdBuet) && e.NoEmpresa == entidadIdBuet) ||
                        (!string.IsNullOrEmpty(entidadIdSivilab) && e.NoEmpresa == entidadIdSivilab) ||
                        (idNumerico.HasValue && e.CveEmpresa == idNumerico.Value));
                    if (emp != null && nuevoPublicarBue.HasValue)
                    {
                        emp.PublicarBUE = nuevoPublicarBue.Value;
                        await db.SaveChangesAsync();
                        idNumerico ??= emp.CveEmpresa;
                    }
                }
                else if (tipoNorm == "VACANTE")
                {
                    var vac = await db.Vacantes.FirstOrDefaultAsync(v =>
                        (!string.IsNullOrEmpty(entidadIdBuet) && v.NoVacante == entidadIdBuet) ||
                        (!string.IsNullOrEmpty(entidadIdSivilab) && v.NoVacante == entidadIdSivilab) ||
                        (idNumerico.HasValue && v.CveVacante == idNumerico.Value));
                    if (vac != null && nuevoPublicarBue.HasValue)
                    {
                        vac.PublicarBUE = nuevoPublicarBue.Value;
                        await db.SaveChangesAsync();
                        idNumerico ??= vac.CveVacante;
                    }
                }
                else if (tipoNorm == "CANDIDATO")
                {
                    var sol = await db.Solicitantes.FirstOrDefaultAsync(s =>
                        (!string.IsNullOrEmpty(entidadIdBuet) && s.NoCandidato == entidadIdBuet) ||
                        (!string.IsNullOrEmpty(entidadIdSivilab) && s.NoCandidato == entidadIdSivilab) ||
                        (idNumerico.HasValue && s.CveSolicitante == idNumerico.Value));
                    if (sol != null && nuevoPublicarBue.HasValue)
                    {
                        sol.PublicarBUE = nuevoPublicarBue.Value;
                        await db.SaveChangesAsync();
                        idNumerico ??= sol.CveSolicitante;
                    }
                }
                else if (tipoNorm == "POSTULACION")
                {
                    var envio = await db.EnvioSeguimientos.FirstOrDefaultAsync(es =>
                        (!string.IsNullOrEmpty(entidadIdBuet) && es.NoPostulacion == entidadIdBuet) ||
                        (!string.IsNullOrEmpty(entidadIdSivilab) && es.NoPostulacion == entidadIdSivilab) ||
                        (idNumerico.HasValue && es.CveEnvio == idNumerico.Value));
                    if (envio != null)
                    {
                        envio.Status = estadoNorm switch
                        {
                            "ACEPTADA" or "APROBADA" => 4,
                            "RECHAZADO" or "RECHAZADA" or "VETADA" => 3,
                            "ENTREVISTA" or "VISTO" or "REVISION" or "EN_REVISION" => 2,
                            _ => 1
                        };
                        await db.SaveChangesAsync();
                        idNumerico ??= envio.CveEnvio;
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Error al aplicar respuesta de validación: {ex.Message}");
            }

            try
            {
                using var conn = new SqlConnection(GetConnectionString());
                await conn.OpenAsync();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = @"
                    IF OBJECT_ID('BuetIdempotencyLog', 'U') IS NOT NULL
                    UPDATE BuetIdempotencyLog
                    SET EstadoValidacion = @Est, EntidadIdSivilab = ISNULL(@SivId, EntidadIdSivilab), MotivoRechazo = @Motivo
                    WHERE CorrelationId = @Corr";
                cmd.Parameters.Add(new SqlParameter("@Est", estadoNorm));
                cmd.Parameters.Add(new SqlParameter("@SivId", (object?)entidadIdSivilab ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@Motivo", (object?)motivoClean ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@Corr", correlationId));
                await cmd.ExecuteNonQueryAsync();
            }
            catch { }

            await CrearBackupInternoAsync(
                tipoNorm,
                idNumerico,
                null,
                idNumerico,
                "ENTRANTE",
                rawJson,
                $"Respuesta BUET: {estadoNorm}",
                $"CorrelationId: {correlationId} | EntidadSivilab: {entidadIdSivilab}");

            await NotificarAdministradoresAsync(
                $"🔄 Respuesta BUET [{tipoNorm}] → {estadoNorm}" + (string.IsNullOrWhiteSpace(motivoClean) ? "" : $" ({motivoClean})"),
                "/buzonbuet");

            return new SivilabValidacionResponseDto
            {
                CorrelationId = correlationId,
                EstadoValidacion = estadoNorm,
                EntidadIdSivilab = entidadIdSivilab ?? (idNumerico.HasValue ? $"SIV-{tipoNorm[..Math.Min(3, tipoNorm.Length)]}-{idNumerico}" : entidadIdBuet),
                MotivoRechazo = motivoClean
            };
        }

        public async Task<bool> DescartarRegistroBuzonAsync(string tipo, int idBuzon, string usuario)
        {
            var tipoUpper = tipo.ToUpper();
            if (tipoUpper == "POSTULACION" || tipoUpper == "POSTULACIONES")
            {
                try
                {
                    await _context.Database.ExecuteSqlRawAsync(
                        "EXEC sp_Bue_Buzon_ActualizarEstatusPostulacion @p0, @p1, @p2",
                        idBuzon, "Descartado", usuario);
                }
                catch
                {
                    using var conn = new SqlConnection(GetConnectionString());
                    await conn.OpenAsync();
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = "UPDATE BuzonBuetPostulaciones SET Estado = 'Descartado', ProcesadoPor = @U, FechaProcesamiento = GETDATE() WHERE IdBuzon = @Id";
                    cmd.Parameters.Add(new SqlParameter("@U", usuario));
                    cmd.Parameters.Add(new SqlParameter("@Id", idBuzon));
                    await cmd.ExecuteNonQueryAsync();
                }
                return true;
            }

            string sp = tipoUpper switch
            {
                "EMPRESA" => "sp_Bue_Buzon_ActualizarEstatusEmpresa",
                "VACANTE" => "sp_Bue_Buzon_ActualizarEstatusVacante",
                "SOLICITANTE" or "CANDIDATO" => "sp_Bue_Buzon_ActualizarEstatusSolicitante",
                _ => throw new ArgumentException("Tipo de entidad no válido. Debe ser EMPRESA, VACANTE, SOLICITANTE o POSTULACION.")
            };

            await _context.Database.ExecuteSqlRawAsync(
                $"EXEC {sp} @p0, @p1",
                idBuzon, "Descartado");

            return true;
        }

        private static bool EsRegistroSalienteDeSivilab(string json)
        {
            if (string.IsNullOrWhiteSpace(json)) return false;
            return json.Contains("\"origen\":\"SIVILAB", StringComparison.OrdinalIgnoreCase)
                || json.Contains("\"origen\": \"SIVILAB", StringComparison.OrdinalIgnoreCase)
                || json.Contains("\"sistemaOrigen\":\"SIVILAB\"", StringComparison.OrdinalIgnoreCase)
                || json.Contains("\"sistemaOrigen\": \"SIVILAB\"", StringComparison.OrdinalIgnoreCase)
                || json.Contains("\"idSivilab\":", StringComparison.OrdinalIgnoreCase)
                || json.Contains("\"folioSILAP\":", StringComparison.OrdinalIgnoreCase);
        }

        public async Task<List<BuetPendienteItemDto>> ObtenerTodosPendientesAsync(bool incluirTodosEstatus = false)
        {
            var list = new List<BuetPendienteItemDto>();
            using var conn = new SqlConnection(GetConnectionString());
            await conn.OpenAsync();

            static bool CoincideEstatus(string estatus, bool incluirTodos) =>
                incluirTodos ||
                estatus.Equals("Pendiente", StringComparison.OrdinalIgnoreCase) ||
                estatus.Equals("ENTRANTE_BUET", StringComparison.OrdinalIgnoreCase);

            // 1. Empresas
            try
            {
                using var cmd = conn.CreateCommand();
                if (incluirTodosEstatus)
                {
                    cmd.CommandText = "SELECT TOP 200 Id, IdBue, RFC, RazonSocial, JsonData, Estatus, FechaRecepcion FROM Bue_Empresas_Pendientes ORDER BY Id DESC";
                }
                else
                {
                    cmd.CommandText = "sp_Bue_Buzon_ListarEmpresas";
                    cmd.CommandType = CommandType.StoredProcedure;
                }
                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    var estatus = r.GetString(5);
                    var json = r.GetString(4);
                    // Solo incluir eventos genuinamente entrantes desde BUET/Microservicio (no los salientes de SIVILAB)
                    if (!EsRegistroSalienteDeSivilab(json) && CoincideEstatus(estatus, incluirTodosEstatus))
                    {
                        list.Add(new BuetPendienteItemDto
                        {
                            Id = r.GetInt32(0),
                            IdBue = r.GetInt32(1),
                            Referencia = r.IsDBNull(3) ? (r.IsDBNull(2) ? "" : r.GetString(2)) : r.GetString(3),
                            JsonData = json,
                            Estatus = estatus,
                            TipoEntidad = "EMPRESA",
                            FechaRecepcion = r.FieldCount > 6 && !r.IsDBNull(6) ? r.GetDateTime(6) : DateTime.Now
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] ListarEmpresas: {ex.Message}");
            }

            // 2. Vacantes
            try
            {
                using var cmd = conn.CreateCommand();
                if (incluirTodosEstatus)
                {
                    cmd.CommandText = "SELECT TOP 200 Id, IdBue, Titulo, IdEmpresaSivilab, JsonData, Estatus, FechaRecepcion FROM Bue_Vacantes_Pendientes ORDER BY Id DESC";
                }
                else
                {
                    cmd.CommandText = "sp_Bue_Buzon_ListarVacantes";
                    cmd.CommandType = CommandType.StoredProcedure;
                }
                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    var estatus = r.GetString(5);
                    var json = r.GetString(4);
                    if (!EsRegistroSalienteDeSivilab(json) && CoincideEstatus(estatus, incluirTodosEstatus))
                    {
                        list.Add(new BuetPendienteItemDto
                        {
                            Id = r.GetInt32(0),
                            IdBue = r.GetInt32(1),
                            Referencia = r.IsDBNull(2) ? "" : r.GetString(2),
                            JsonData = json,
                            Estatus = estatus,
                            TipoEntidad = "VACANTE",
                            FechaRecepcion = r.FieldCount > 6 && !r.IsDBNull(6) ? r.GetDateTime(6) : DateTime.Now
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] ListarVacantes: {ex.Message}");
            }

            // 3. Solicitantes
            try
            {
                using var cmd = conn.CreateCommand();
                if (incluirTodosEstatus)
                {
                    cmd.CommandText = "SELECT TOP 200 Id, IdBue, CURP, NombreCompleto, JsonData, Estatus, FechaRecepcion FROM Bue_Solicitantes_Pendientes ORDER BY Id DESC";
                }
                else
                {
                    cmd.CommandText = "sp_Bue_Buzon_ListarSolicitantes";
                    cmd.CommandType = CommandType.StoredProcedure;
                }
                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    var estatus = r.GetString(5);
                    var json = r.GetString(4);
                    if (!EsRegistroSalienteDeSivilab(json) && CoincideEstatus(estatus, incluirTodosEstatus))
                    {
                        list.Add(new BuetPendienteItemDto
                        {
                            Id = r.GetInt32(0),
                            IdBue = r.GetInt32(1),
                            Referencia = r.IsDBNull(3) ? (r.IsDBNull(2) ? "" : r.GetString(2)) : r.GetString(3),
                            JsonData = json,
                            Estatus = estatus,
                            TipoEntidad = "SOLICITANTE",
                            FechaRecepcion = r.FieldCount > 6 && !r.IsDBNull(6) ? r.GetDateTime(6) : DateTime.Now
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] ListarSolicitantes: {ex.Message}");
            }

            // 4. Postulaciones
            try
            {
                using var cmd = conn.CreateCommand();
                try
                {
                    if (incluirTodosEstatus) throw new InvalidOperationException("Consultar todos los estatus");
                    cmd.CommandText = "sp_Bue_Buzon_ListarPostulaciones";
                    cmd.CommandType = CommandType.StoredProcedure;
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        var estatus = r["Estado"]?.ToString() ?? "Pendiente";
                        if (CoincideEstatus(estatus, incluirTodosEstatus))
                        {
                            var puesto = r["PuestoOfrecido"]?.ToString();
                            var cand = r["CandidatoNombre"]?.ToString();
                            var vacId = r["VacanteIdBuet"]?.ToString();
                            var refText = !string.IsNullOrWhiteSpace(puesto)
                                ? $"Postulado a: {puesto} ({cand})"
                                : $"Postulado a oferta #{vacId}";
                            list.Add(new BuetPendienteItemDto
                            {
                                Id = Convert.ToInt32(r["IdBuzon"]),
                                IdBue = Math.Abs((r["IdPostulacionBuet"]?.ToString() ?? "").GetHashCode()),
                                Referencia = refText.Trim(),
                                JsonData = r["RawJson"]?.ToString() ?? "{}",
                                Estatus = estatus,
                                TipoEntidad = "POSTULACION",
                                FechaRecepcion = r["FechaRecepcion"] != DBNull.Value ? Convert.ToDateTime(r["FechaRecepcion"]) : DateTime.Now
                            });
                        }
                    }
                }
                catch
                {
                    using var cmdFb = conn.CreateCommand();
                    cmdFb.CommandText = @"
                        SELECT p.IdBuzon,
                               ISNULL(p.IdPostulacionBuet,'') AS IdPostulacionBuet,
                               ISNULL(p.VacanteIdBuet,'') AS VacanteIdBuet,
                               ISNULL(p.CandidatoIdBuet,'') AS CandidatoIdBuet,
                               ISNULL(p.RawJson,'{}') AS RawJson,
                               ISNULL(p.Estado,'Pendiente') AS Estado,
                               ISNULL(p.FechaRecepcion, GETDATE()) AS FechaRecepcion,
                               ISNULL(v.PuestoOfrecido, ISNULL(bv.Titulo, '')) AS PuestoOfrecido,
                               ISNULL(emp.Nombre, '') AS EmpresaNombre,
                               COALESCE(
                                   NULLIF(LTRIM(RTRIM(ISNULL(s.Nombre,'') + ' ' + ISNULL(s.Paterno,'') + ' ' + ISNULL(s.Materno,''))), ''),
                                   NULLIF(LTRIM(RTRIM(ISNULL(bs.NombreCompleto,''))), ''),
                                   ''
                               ) AS CandidatoNombre,
                               CASE WHEN v.cveVacante IS NOT NULL THEN 1 ELSE 0 END AS OfertaExiste,
                               CASE WHEN s.cveSolicitante IS NOT NULL THEN 1 ELSE 0 END AS CandidatoExiste
                        FROM BuzonBuetPostulaciones p
                        OUTER APPLY (
                            SELECT TOP 1 vac.cveVacante, vac.PuestoOfrecido, vac.cveEmpresa
                            FROM Vacantes vac
                            WHERE (p.VacanteIdBuet IS NOT NULL AND p.VacanteIdBuet <> ''
                                   AND (TRY_CAST(vac.NoVacante AS VARCHAR(100)) = p.VacanteIdBuet OR vac.FolioSIISNE = p.VacanteIdBuet))
                        ) v
                        LEFT JOIN CatEmpresa emp ON emp.cveEmpresa = v.cveEmpresa
                        OUTER APPLY (
                            SELECT TOP 1 sol.cveSolicitante, sol.Nombre, sol.Paterno, sol.Materno
                            FROM Solicitante sol
                            WHERE (p.CandidatoIdBuet IS NOT NULL AND p.CandidatoIdBuet <> ''
                                   AND (TRY_CAST(sol.NoCandidato AS VARCHAR(100)) = p.CandidatoIdBuet OR sol.FolioSiisne = p.CandidatoIdBuet))
                        ) s
                        OUTER APPLY (
                            SELECT TOP 1 bvp.Titulo
                            FROM Bue_Vacantes_Pendientes bvp
                            WHERE v.cveVacante IS NULL
                              AND p.VacanteIdBuet IS NOT NULL AND p.VacanteIdBuet <> ''
                              AND (CAST(bvp.IdBue AS VARCHAR(50)) = p.VacanteIdBuet OR bvp.JsonData LIKE '%' + p.VacanteIdBuet + '%')
                            ORDER BY bvp.Id DESC
                        ) bv
                        OUTER APPLY (
                            SELECT TOP 1 bsp.NombreCompleto
                            FROM Bue_Solicitantes_Pendientes bsp
                            WHERE s.cveSolicitante IS NULL
                              AND p.CandidatoIdBuet IS NOT NULL AND p.CandidatoIdBuet <> ''
                              AND (CAST(bsp.IdBue AS VARCHAR(50)) = p.CandidatoIdBuet OR bsp.JsonData LIKE '%' + p.CandidatoIdBuet + '%')
                            ORDER BY bsp.Id DESC
                        ) bs
                        WHERE (@Todos = 1 OR ISNULL(p.Estado,'Pendiente') IN ('Pendiente','ENTRANTE_BUET'))";
                    cmdFb.Parameters.Add(new SqlParameter("@Todos", incluirTodosEstatus ? 1 : 0));
                    using var r = await cmdFb.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        var puesto = r["PuestoOfrecido"]?.ToString()?.Trim() ?? "";
                        var empresa = r["EmpresaNombre"]?.ToString()?.Trim() ?? "";
                        var cand = r["CandidatoNombre"]?.ToString()?.Trim() ?? "";
                        var vacId = r["VacanteIdBuet"]?.ToString()?.Trim() ?? "";
                        var ofertaExiste = Convert.ToInt32(r["OfertaExiste"]) == 1;
                        var candidatoExiste = Convert.ToInt32(r["CandidatoExiste"]) == 1;

                        var refText = !string.IsNullOrWhiteSpace(puesto)
                            ? $"Postulado a: {puesto}" + (!string.IsNullOrWhiteSpace(cand) ? $" ({cand})" : "")
                            : $"Postulado a oferta #{vacId}";
                        list.Add(new BuetPendienteItemDto
                        {
                            Id = Convert.ToInt32(r["IdBuzon"]),
                            IdBue = Math.Abs((r["IdPostulacionBuet"]?.ToString() ?? "").GetHashCode()),
                            Referencia = refText.Trim(),
                            JsonData = r["RawJson"]?.ToString() ?? "{}",
                            Estatus = r["Estado"]?.ToString() ?? "Pendiente",
                            TipoEntidad = "POSTULACION",
                            FechaRecepcion = r["FechaRecepcion"] != DBNull.Value ? Convert.ToDateTime(r["FechaRecepcion"]) : DateTime.Now,
                            OfertaNombre = string.IsNullOrWhiteSpace(puesto) ? null : puesto,
                            EmpresaNombre = string.IsNullOrWhiteSpace(empresa) ? null : empresa,
                            CandidatoNombre = string.IsNullOrWhiteSpace(cand) ? null : cand,
                            OfertaExiste = ofertaExiste,
                            CandidatoExiste = candidatoExiste
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] ListarPostulaciones: {ex.Message}");
            }

            return list.OrderByDescending(x => x.FechaRecepcion).ToList();
        }
    }
}
