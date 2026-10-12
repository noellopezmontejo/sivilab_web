using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.Controllers;
using System.Security.Claims;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.Http;
using Dapper;

namespace Sivilab.WebApi.Filters
{
    public class AuditActionFilter : IAsyncActionFilter
    {
        private readonly string _connectionString;

        public AuditActionFilter(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") 
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");
        }

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var request = context.HttpContext.Request;
            var path = request.Path.Value ?? string.Empty;
            var method = request.Method;

            // Evitar recursión infinita, polling de notificaciones o peticiones estáticas
            if (path.StartsWith("/api/auditoria", StringComparison.OrdinalIgnoreCase) ||
                path.StartsWith("/api/notificaciones", StringComparison.OrdinalIgnoreCase) ||
                path.StartsWith("/swagger", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/health", StringComparison.OrdinalIgnoreCase))
            {
                await next();
                return;
            }

            // Operaciones de modificación (siempre se auditan)
            bool isModification = method == HttpMethods.Post || method == HttpMethods.Put || method == HttpMethods.Delete || method == "PATCH";

            // Operaciones de consulta (GET en módulos clave del sistema)
            bool isGetToAudit = method == HttpMethods.Get && (
                path.Contains("/buscadores", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/consejeros", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/empresas", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/vacantes", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/ofertas", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/citas", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/atencion", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/callcenter", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/usuarios", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/AtencionCiudadana", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/eventos", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/estadistica", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/reportes", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/perfil", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/admin", StringComparison.OrdinalIgnoreCase)
            );

            if (isModification || isGetToAudit)
            {
                var user = context.HttpContext.User;
                string usuarioIdStr = user.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? user.FindFirst("id")?.Value;
                string userType = user.FindFirst(ClaimTypes.Role)?.Value ?? user.FindFirst("userType")?.Value ?? user.FindFirst("rol")?.Value;

                int? usuarioId = null;
                if (int.TryParse(usuarioIdStr, out int uid))
                {
                    usuarioId = uid;
                }

                // Extraer FilaId si viene en la ruta o argumentos
                int? filaId = null;
                if (context.RouteData.Values.TryGetValue("id", out var routeIdObj) && int.TryParse(routeIdObj?.ToString(), out int rId))
                {
                    filaId = rId;
                }
                else if (context.ActionArguments.TryGetValue("id", out var argIdObj) && int.TryParse(argIdObj?.ToString(), out int aId))
                {
                    filaId = aId;
                }
                else if (context.ActionArguments.TryGetValue("idMemorandum", out var memIdObj) && int.TryParse(memIdObj?.ToString(), out int mId))
                {
                    filaId = mId;
                }
                else if (context.ActionArguments.TryGetValue("cveSolicitante", out var solIdObj) && int.TryParse(solIdObj?.ToString(), out int sId))
                {
                    filaId = sId;
                }
                else if (context.ActionArguments.TryGetValue("cveVacante", out var vacIdObj) && int.TryParse(vacIdObj?.ToString(), out int vId))
                {
                    filaId = vId;
                }

                // Extraer motivo o justificación (clave para saber quién elimina qué dato y por qué)
                string motivoExtracted = null;
                if (context.ActionArguments.Count > 0)
                {
                    foreach (var arg in context.ActionArguments.Values)
                    {
                        if (arg == null) continue;
                        var type = arg.GetType();
                        var prop = type.GetProperty("Motivo") ?? 
                                   type.GetProperty("motivo") ??
                                   type.GetProperty("MotivoCancelacion") ??
                                   type.GetProperty("motivoCancelacion") ??
                                   type.GetProperty("Justificacion") ??
                                   type.GetProperty("justificacion") ??
                                   type.GetProperty("Causa") ??
                                   type.GetProperty("causa") ??
                                   type.GetProperty("Observacion") ??
                                   type.GetProperty("observacion");

                        if (prop != null)
                        {
                            var val = prop.GetValue(arg)?.ToString();
                            if (!string.IsNullOrWhiteSpace(val))
                            {
                                motivoExtracted = val;
                                break;
                            }
                        }
                    }
                }

                if (string.IsNullOrEmpty(motivoExtracted) && request.Query.TryGetValue("motivo", out var qMotivo))
                {
                    motivoExtracted = qMotivo.ToString();
                }

                // Serializar argumentos / payload para modificaciones
                object payloadData = null;
                if (isModification && context.ActionArguments.Count > 0)
                {
                    payloadData = context.ActionArguments;
                }

                var ipAddress = context.HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
                var queryString = request.QueryString.HasValue ? request.QueryString.Value : null;

                var descriptor = context.ActionDescriptor as ControllerActionDescriptor;
                var actionName = descriptor != null 
                                    ? $"{descriptor.ControllerName}.{descriptor.ActionName}" 
                                    : path;

                string modulo = descriptor != null ? descriptor.ControllerName : path;

                // Continuar la ejecución de la petición
                var resultContext = await next();

                int statusCode = context.HttpContext.Response.StatusCode;

                // Preparar ValoresNuevos estructurados
                var auditMetadata = new
                {
                    ip = ipAddress,
                    status = statusCode,
                    query = queryString,
                    motivo = motivoExtracted,
                    payload = payloadData
                };

                string valoresNuevosJson = JsonSerializer.Serialize(auditMetadata);
                string valoresAnteriores = !string.IsNullOrEmpty(motivoExtracted) 
                    ? $"[MOTIVO]: {motivoExtracted}" 
                    : null;

                try
                {
                    using (var connection = new SqlConnection(_connectionString))
                    {
                        var parameters = new DynamicParameters();
                        parameters.Add("@UsuarioId", usuarioId);
                        parameters.Add("@UserType", userType);
                        parameters.Add("@Accion", $"[{method}] {actionName}");
                        parameters.Add("@Tabla", modulo);
                        parameters.Add("@FilaId", filaId);
                        parameters.Add("@ValoresAnteriores", valoresAnteriores);
                        parameters.Add("@ValoresNuevos", valoresNuevosJson);

                        await connection.ExecuteAsync("SP_InsertAuditLog", parameters, commandType: System.Data.CommandType.StoredProcedure);
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Error insertando auditoria: {ex.Message}");
                }
            }
            else
            {
                await next();
            }
        }
    }
}
