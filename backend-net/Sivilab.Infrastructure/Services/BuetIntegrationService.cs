using System;
using System.Collections.Generic;
using System.Data;
using System.Net.Http;
using System.Net.Http.Headers;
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

        private readonly string _apiBaseUrl;
        private readonly string _serviceToken;
        private readonly string _syncEndpoint;
        private readonly string _urlSource;

        public BuetIntegrationService(
            HttpClient httpClient,
            IConfiguration configuration,
            SivilabDbContext context)
        {
            _httpClient = httpClient;
            _configuration = configuration;
            _context = context;

            // 1. Resolver URL Base con prioridad: Variable de entorno > Configuración > Fallback
            var envSivilabUrl = Environment.GetEnvironmentVariable("SIVILAB_API_BASE_URL");
            var envBuetUrl = Environment.GetEnvironmentVariable("BUET_API_BASE_URL");
            var configBuetUrl = _configuration["BuetIntegration:ApiBaseUrl"];
            var configBueUrl = _configuration["BueIntegration:ApiBaseUrl"];

            if (!string.IsNullOrWhiteSpace(envSivilabUrl))
            {
                _apiBaseUrl = envSivilabUrl.TrimEnd('/');
                _urlSource = "ENV:SIVILAB_API_BASE_URL";
            }
            else if (!string.IsNullOrWhiteSpace(envBuetUrl))
            {
                _apiBaseUrl = envBuetUrl.TrimEnd('/');
                _urlSource = "ENV:BUET_API_BASE_URL";
            }
            else if (!string.IsNullOrWhiteSpace(configBuetUrl))
            {
                _apiBaseUrl = configBuetUrl.TrimEnd('/');
                _urlSource = "appsettings:BuetIntegration:ApiBaseUrl";
            }
            else if (!string.IsNullOrWhiteSpace(configBueUrl))
            {
                _apiBaseUrl = configBueUrl.TrimEnd('/');
                _urlSource = "appsettings:BueIntegration:ApiBaseUrl";
            }
            else
            {
                _apiBaseUrl = "https://empleos.chiapas.gob.mx/buet-service/api";
                _urlSource = "DefaultFallback";
            }

            // 2. Resolver Token Servicio a Servicio
            var envServiceToken = Environment.GetEnvironmentVariable("BUET_SERVICE_TOKEN")
                               ?? Environment.GetEnvironmentVariable("SIVILAB_SERVICE_TOKEN");
            var configServiceToken = _configuration["BuetIntegration:ServiceToken"]
                                  ?? _configuration["BueIntegration:ApiKey"];

            _serviceToken = !string.IsNullOrWhiteSpace(envServiceToken)
                ? envServiceToken
                : (!string.IsNullOrWhiteSpace(configServiceToken) ? configServiceToken : "buet-sivilab-s2s-token-2026-secret-key");

            _syncEndpoint = _configuration["BuetIntegration:SyncEndpoint"] ?? "/sync/pendientes";

            // Configurar headers por defecto en HttpClient
            _httpClient.Timeout = TimeSpan.FromSeconds(15);
            _httpClient.DefaultRequestHeaders.Clear();
            _httpClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
            if (!string.IsNullOrEmpty(_serviceToken))
            {
                _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _serviceToken);
                _httpClient.DefaultRequestHeaders.Add("X-Service-Token", _serviceToken);
            }
        }

        public BuetConfigInfoDto ObtenerConfigInfo()
        {
            return new BuetConfigInfoDto
            {
                BaseUrl = _apiBaseUrl,
                HasServiceToken = !string.IsNullOrEmpty(_serviceToken),
                SyncEndpoint = _syncEndpoint,
                Source = _urlSource
            };
        }

        public bool ValidarServiceToken(string? token)
        {
            if (string.IsNullOrWhiteSpace(token)) return false;
            var cleanToken = token.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
                ? token.Substring(7).Trim()
                : token.Trim();

            return string.Equals(cleanToken, _serviceToken, StringComparison.Ordinal);
        }

        public async Task<BuetSyncResultDto> DescargarDatosPendientesAsync()
        {
            var resultado = new BuetSyncResultDto();
            var targetUrl = $"{_apiBaseUrl}{_syncEndpoint}";

            try
            {
                var request = new HttpRequestMessage(HttpMethod.Get, targetUrl);
                if (!string.IsNullOrEmpty(_serviceToken))
                {
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _serviceToken);
                    request.Headers.TryAddWithoutValidation("X-Service-Token", _serviceToken);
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
                    resultado.Mensaje = "Payload recibido vacío o sin formato reconocido.";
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
                        }
                        catch (Exception ex)
                        {
                            resultado.Detalles.Add($"Error al recibir Solicitante BUE #{sol.IdBue}: {ex.Message}");
                        }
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
                var payload = new
                {
                    IdSivilab = empresa.CveEmpresa,
                    Nombre = empresa.Nombre,
                    RFC = empresa.RFC,
                    Email = empresa.Email,
                    Telefono = empresa.Telefono,
                    CveEstado = empresa.CveEstados,
                    CveMunicipio = empresa.CveMunicipios,
                    Direccion = empresa.Direccion,
                    NumExterior = empresa.NumExterior,
                    CodigoPostal = empresa.CodigoPostal
                };

                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                await _httpClient.PostAsync($"{_apiBaseUrl}/sivilab/empresas", content);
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
                var payload = new
                {
                    IdSivilab = vacante.CveVacante,
                    IdEmpresaSivilab = vacante.CveEmpresa,
                    Titulo = vacante.PuestoOfrecido,
                    CveOcupacion = vacante.CveOcupacion,
                    Salario = vacante.Salario,
                    CveEscolaridadMin = vacante.CveEscolaridadMin,
                    CveEstado = vacante.CveEstado,
                    CveMunicipio = vacante.CveMunicipio,
                    NoPlazas = vacante.NoPlazas
                };

                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                await _httpClient.PostAsync($"{_apiBaseUrl}/sivilab/ofertas", content);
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
                var payload = new
                {
                    IdSivilab = solicitante.CveSolicitante,
                    Curp = solicitante.Curp,
                    Nombre = solicitante.Nombre,
                    Paterno = solicitante.Paterno,
                    Materno = solicitante.Materno,
                    Email = solicitante.Email,
                    Telefono = solicitante.Telefono,
                    CveOcupacion = solicitante.CveOcupacion,
                    CveEscolaridad = solicitante.CveEscolaridad,
                    CveEstado = solicitante.CveEstado
                };

                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                await _httpClient.PostAsync($"{_apiBaseUrl}/sivilab/candidatos", content);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuetIntegration] Excepción al publicar Solicitante: {ex.Message}");
            }
        }
    }
}
