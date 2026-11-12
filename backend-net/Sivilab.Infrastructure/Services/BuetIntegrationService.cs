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

        private readonly string _defaultApiBaseUrl;
        private readonly string _defaultServiceToken;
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
            SivilabDbContext context)
        {
            _httpClient = httpClient;
            _configuration = configuration;
            _context = context;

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
                _defaultApiBaseUrl = "https://empleos.chiapas.gob.mx/buet-service/api";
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

            _syncEndpoint = _configuration["BuetIntegration:SyncEndpoint"] ?? "/sync/pendientes";

            _httpClient.Timeout = TimeSpan.FromSeconds(25);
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

            // 1. Descarga automática (PULL de datos desde el Microservicio a SIVILAB)
            var resultadoPull = await DescargarDatosPendientesAsync();

            // 2. Envío automático (PUSH de ofertas/datos generados en SIVILAB al Microservicio)
            var resultadoPush = await EnviarPullPendienteAlMicroservicioAsync();

            var exitoTotal = resultadoPull.Exitoso && resultadoPush.Exitoso;
            _autoSyncState.UltimaEjecucionExitosa = exitoTotal;
            _autoSyncState.TotalCiclosCompletados++;
            _autoSyncState.EstadoConexion = exitoTotal ? "En línea / Sincronizado" : "Atención / En espera de reintento";

            var resumen = $"Ciclo completado. PULL: {resultadoPull.TotalDescargados} registros recibidos (Emp: {resultadoPull.EmpresasProcesadas}, Vac: {resultadoPull.VacantesProcesadas}, Sol: {resultadoPull.SolicitantesProcesados}). PUSH: {resultadoPush.Mensaje}";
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
        // PULL: DESCARGA DE DATOS PENDIENTES & CONFIRMACIÓN (ACK)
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
                if (!string.IsNullOrEmpty(activeToken))
                {
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", activeToken);
                    request.Headers.TryAddWithoutValidation("X-Service-Token", activeToken);
                }

                var response = await _httpClient.SendAsync(request);

                if (!response.IsSuccessStatusCode)
                {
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

                var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                var payload = JsonSerializer.Deserialize<BuetSyncPayloadDto>(jsonString, options);

                if (payload == null)
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = "Respuesta recibida sin formato reconocido de lote.";
                    return resultado;
                }

                // 1. Procesar Empresas Pendientes vía Stored Procedure
                if (payload.Empresas != null && payload.Empresas.Count > 0)
                {
                    foreach (var emp in payload.Empresas)
                    {
                        try
                        {
                            var rawJson = emp.RawJson ?? (emp.Payload.HasValue ? emp.Payload.Value.GetRawText() : JsonSerializer.Serialize(emp));
                            await RecibirEmpresaDirectaAsync(emp.IdBue, emp.RFC, emp.RazonSocial, rawJson);
                            resultado.EmpresasProcesadas++;
                            idsEmpresasRecibidas.Add(emp.IdBue);
                        }
                        catch (Exception ex)
                        {
                            resultado.Detalles.Add($"Error al recibir Empresa BUE #{emp.IdBue}: {ex.Message}");
                        }
                    }
                }

                // 2. Procesar Vacantes Pendientes vía Stored Procedure
                if (payload.Vacantes != null && payload.Vacantes.Count > 0)
                {
                    foreach (var vac in payload.Vacantes)
                    {
                        try
                        {
                            var rawJson = vac.RawJson ?? (vac.Payload.HasValue ? vac.Payload.Value.GetRawText() : JsonSerializer.Serialize(vac));
                            await RecibirVacanteDirectaAsync(vac.IdBue, vac.Titulo, vac.IdEmpresaSivilab, rawJson);
                            resultado.VacantesProcesadas++;
                            idsVacantesRecibidas.Add(vac.IdBue);
                        }
                        catch (Exception ex)
                        {
                            resultado.Detalles.Add($"Error al recibir Vacante BUE #{vac.IdBue}: {ex.Message}");
                        }
                    }
                }

                // 3. Procesar Solicitantes Pendientes vía Stored Procedure
                if (payload.Solicitantes != null && payload.Solicitantes.Count > 0)
                {
                    foreach (var sol in payload.Solicitantes)
                    {
                        try
                        {
                            var rawJson = sol.RawJson ?? (sol.Payload.HasValue ? sol.Payload.Value.GetRawText() : JsonSerializer.Serialize(sol));
                            await RecibirSolicitanteDirectaAsync(sol.IdBue, sol.CURP, sol.NombreCompleto, rawJson);
                            resultado.SolicitantesProcesados++;
                            idsSolicitantesRecibidos.Add(sol.IdBue);
                        }
                        catch (Exception ex)
                        {
                            resultado.Detalles.Add($"Error al recibir Solicitante BUE #{sol.IdBue}: {ex.Message}");
                        }
                    }
                }

                // 4. Confirmar (ACK) al Microservicio los IDs descargados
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
                        if (!string.IsNullOrEmpty(activeToken))
                        {
                            ackRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", activeToken);
                            ackRequest.Headers.TryAddWithoutValidation("X-Service-Token", activeToken);
                        }
                        await _httpClient.SendAsync(ackRequest);
                    }
                    catch (Exception exAck)
                    {
                        resultado.Detalles.Add($"Aviso de confirmación ACK: {exAck.Message}");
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
                // Consultar vacantes de SIVILAB con PublicarBUE = true
                var vacantesPublicables = await _context.Vacantes
                    .AsNoTracking()
                    .Where(v => v.PublicarBUE == true && (v.Estatus == 1 || v.Estatus == null))
                    .OrderByDescending(v => v.CveVacante)
                    .Take(25)
                    .Select(v => new
                    {
                        IdSivilab = v.CveVacante,
                        IdEmpresaSivilab = v.CveEmpresa,
                        Titulo = v.PuestoOfrecido,
                        Salario = v.Salario,
                        NoPlazas = v.NoPlazas,
                        CveMunicipio = v.CveMunicipio,
                        FechaRegistro = v.Fecha
                    })
                    .ToListAsync();

                if (vacantesPublicables.Count == 0)
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = "No hay datos locales pendientes de enviar al microservicio.";
                    return resultado;
                }

                var batchPayload = new
                {
                    Origen = "SIVILAB_CHIAPAS",
                    FechaEnvio = DateTime.Now,
                    TotalOfertas = vacantesPublicables.Count,
                    Ofertas = vacantesPublicables
                };

                var request = new HttpRequestMessage(HttpMethod.Post, targetUrl)
                {
                    Content = new StringContent(JsonSerializer.Serialize(batchPayload), Encoding.UTF8, "application/json")
                };

                if (!string.IsNullOrEmpty(activeToken))
                {
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", activeToken);
                    request.Headers.TryAddWithoutValidation("X-Service-Token", activeToken);
                }

                // Enviar pull de datos y esperar la respuesta del microservicio
                var response = await _httpClient.SendAsync(request);

                if (response.IsSuccessStatusCode)
                {
                    resultado.Exitoso = true;
                    resultado.Mensaje = $"Lote de {vacantesPublicables.Count} ofertas enviado exitosamente. Microservicio respondió HTTP {(int)response.StatusCode} OK.";
                }
                else
                {
                    resultado.Exitoso = false;
                    resultado.Mensaje = $"Microservicio respondió HTTP {(int)response.StatusCode} ({response.ReasonPhrase}) al enviar lote SIVILAB.";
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
    }
}
