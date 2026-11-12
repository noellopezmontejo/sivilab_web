using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Sivilab.Core.Interfaces;

namespace Sivilab.WebApi.Services
{
    public class BuetAutoSyncBackgroundService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<BuetAutoSyncBackgroundService> _logger;

        public BuetAutoSyncBackgroundService(
            IServiceScopeFactory scopeFactory,
            ILogger<BuetAutoSyncBackgroundService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation(">>> [BUET] Motor de Sincronización Automática con Microservicio iniciado.");

            // Espera inicial de 15 segundos para dar tiempo a que la aplicación arranque completamente
            await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);

            while (!stoppingToken.IsCancellationRequested)
            {
                var delayMinutes = 3;

                try
                {
                    using (var scope = _scopeFactory.CreateScope())
                    {
                        var buetService = scope.ServiceProvider.GetRequiredService<IBuetIntegrationService>();
                        var autoSyncStatus = await buetService.ObtenerEstadoAutoSyncAsync();

                        delayMinutes = Math.Max(1, autoSyncStatus.IntervaloMinutos);

                        if (autoSyncStatus.AutoSyncHabilitado)
                        {
                            _logger.LogInformation(">>> [BUET] Iniciando ciclo automático de Pull & Push con Microservicio BUET...");
                            var resultado = await buetService.EjecutarCicloCompletoSyncAsync();
                            _logger.LogInformation(">>> [BUET] Ciclo automático finalizado. Resultado: {Mensaje}", resultado.Mensaje);
                        }
                        else
                        {
                            _logger.LogInformation(">>> [BUET] Sincronización automática en pausa por configuración.");
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, ">>> [BUET] Error durante la ejecución del ciclo automático de sincronización.");
                }

                // Esperar el intervalo configurado antes de la siguiente corrida
                try
                {
                    await Task.Delay(TimeSpan.FromMinutes(delayMinutes), stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
            }

            _logger.LogInformation(">>> [BUET] Motor de Sincronización Automática detenido.");
        }
    }
}
