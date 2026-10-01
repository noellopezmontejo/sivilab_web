using System;
using System.IO;
using System.Text;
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
            var method = request.Method;

            // De acuerdo a las instrucciones del usuario:
            // Registrar peticiones de modificacion (POST, PUT, DELETE) 
            // Y consultas (GET) de perfiles/empresas/ofertas
            bool isModification = method == HttpMethods.Post || method == HttpMethods.Put || method == HttpMethods.Delete;
            bool isGetToAudit = method == HttpMethods.Get && 
                (request.Path.Value.Contains("/perfil", StringComparison.OrdinalIgnoreCase) ||
                 request.Path.Value.Contains("/empresas", StringComparison.OrdinalIgnoreCase) ||
                 request.Path.Value.Contains("/ofertas", StringComparison.OrdinalIgnoreCase) ||
                 request.Path.Value.Contains("/vacantes", StringComparison.OrdinalIgnoreCase));

            if (isModification || isGetToAudit)
            {
                // Obtenemos informacion del usuario si esta autenticado
                var user = context.HttpContext.User;
                string usuarioIdStr = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                string userType = user.FindFirst(ClaimTypes.Role)?.Value ?? user.FindFirst("userType")?.Value;
                
                int? usuarioId = null;
                if (int.TryParse(usuarioIdStr, out int uid))
                {
                    usuarioId = uid;
                }

                // Intentamos capturar el body si es necesario
                string requestBody = string.Empty;
                if (isModification)
                {
                    if (context.ActionArguments.Count > 0)
                    {
                        try
                        {
                            requestBody = System.Text.Json.JsonSerializer.Serialize(context.ActionArguments);
                        }
                        catch { }
                    }
                }

                var actionName = context.ActionDescriptor is ControllerActionDescriptor descriptor 
                                    ? $"{descriptor.ControllerName}.{descriptor.ActionName}" 
                                    : request.Path.Value;

                // Continuar la peticion
                var resultContext = await next();

                // Aqui la peticion ha concluido. Registramos en la BD.
                try
                {
                    using (var connection = new SqlConnection(_connectionString))
                    {
                        var parameters = new DynamicParameters();
                        parameters.Add("@UsuarioId", usuarioId);
                        parameters.Add("@UserType", userType);
                        parameters.Add("@Accion", $"[{method}] {actionName}");
                        parameters.Add("@Tabla", request.Path.Value); // Usando Path como referencia a Tabla
                        parameters.Add("@FilaId", null);
                        parameters.Add("@ValoresAnteriores", null);
                        parameters.Add("@ValoresNuevos", requestBody);

                        await connection.ExecuteAsync("SP_InsertAuditLog", parameters, commandType: System.Data.CommandType.StoredProcedure);
                    }
                }
                catch (Exception ex)
                {
                    // Si falla el registro, idealmente hacer un log de errores global (ILogger)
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
