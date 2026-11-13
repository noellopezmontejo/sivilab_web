using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Sivilab.Core.Entities;

namespace Sivilab.Core.Services
{
    public interface IBueIntegrationService
    {
        Task PublicarEmpresaAsync(CatEmpresa empresa);
        Task PublicarVacanteAsync(Vacante vacante);
        Task PublicarSolicitanteAsync(Solicitante solicitante);
        Task<int> RegistrarSolicitanteEnBuzonAsync(Solicitante solicitante);
    }

    public class BueIntegrationService : IBueIntegrationService
    {
        private readonly HttpClient _httpClient;
        private readonly string _bueApiBaseUrl;
        private readonly string _bueApiKey;

        public BueIntegrationService(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _bueApiBaseUrl = configuration["BueIntegration:ApiBaseUrl"] ?? "https://api.bue.gob.mx/v1";
            _bueApiKey = configuration["BueIntegration:ApiKey"] ?? "";
            
            if (!string.IsNullOrEmpty(_bueApiKey))
            {
                _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_bueApiKey}");
            }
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
                var response = await _httpClient.PostAsync($"{_bueApiBaseUrl}/sivilab/empresas", content);
                
                if (!response.IsSuccessStatusCode)
                {
                    Console.WriteLine($"Error publicando Empresa en BUE: {response.StatusCode}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Excepción al publicar Empresa en BUE: {ex.Message}");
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
                var response = await _httpClient.PostAsync($"{_bueApiBaseUrl}/sivilab/ofertas", content);

                if (!response.IsSuccessStatusCode)
                {
                    Console.WriteLine($"Error publicando Vacante en BUE: {response.StatusCode}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Excepción al publicar Vacante en BUE: {ex.Message}");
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
                var response = await _httpClient.PostAsync($"{_bueApiBaseUrl}/sivilab/candidatos", content);

                if (!response.IsSuccessStatusCode)
                {
                    Console.WriteLine($"Error publicando Solicitante en BUE: {response.StatusCode}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Excepción al publicar Solicitante en BUE: {ex.Message}");
            }
        }

        public Task<int> RegistrarSolicitanteEnBuzonAsync(Solicitante solicitante)
        {
            return Task.FromResult(0);
        }
    }
}
