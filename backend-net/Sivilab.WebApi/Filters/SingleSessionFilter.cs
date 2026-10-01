using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using System.Security.Claims;
using Sivilab.WebApi.Services;

namespace Sivilab.WebApi.Filters
{
    public class SingleSessionFilter : IAsyncActionFilter
    {
        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var user = context.HttpContext.User;

            if (user.Identity != null && user.Identity.IsAuthenticated)
            {
                var userId = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                var tokenSessionId = user.FindFirst("SessionId")?.Value;

                if (!string.IsNullOrEmpty(userId))
                {
                    var currentSessionId = SessionManager.GetSession(userId);
                    
                    // Si hay una sesión registrada en memoria, y el token no tiene sesión o tiene una diferente, bloqueamos.
                    // (Si el servidor se reinició, la memoria estará vacía y permitimos el paso hasta el próximo login)
                    if (!string.IsNullOrEmpty(currentSessionId) && 
                       (string.IsNullOrEmpty(tokenSessionId) || tokenSessionId != currentSessionId))
                    {
                        context.Result = new ObjectResult(new { message = "Sesión expirada o iniciada en otro dispositivo." })
                        {
                            StatusCode = 401
                        };
                        return;
                    }
                }
            }

            await next();
        }
    }
}
