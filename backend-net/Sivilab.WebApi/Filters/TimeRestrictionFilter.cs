using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using System.Security.Claims;

namespace Sivilab.WebApi.Filters
{
    public class TimeRestrictionFilter : IAsyncActionFilter
    {
        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var user = context.HttpContext.User;

            if (user.Identity != null && user.Identity.IsAuthenticated)
            {
                // Check if the user has the specified role among any of their role claims
                var roles = user.FindAll(ClaimTypes.Role).Select(c => c.Value).ToList();
                var userType = user.FindFirst("UserType")?.Value;
                if (userType != null) roles.Add(userType);

                if (roles.Any(r => r.Contains("APOYO DE CONSEJERO DE EMPLEO", StringComparison.OrdinalIgnoreCase)))
                {
                    var currentTime = DateTime.Now.TimeOfDay;
                    var startTime = new TimeSpan(8, 0, 0); // 08:00
                    var endTime = new TimeSpan(16, 0, 0);  // 16:00

                    if (currentTime < startTime || currentTime >= endTime)
                    {
                        context.Result = new ObjectResult(new { message = "Acceso denegado: Su rol solo permite acceso de 08:00 a 16:00 horas." })
                        {
                            StatusCode = 403
                        };
                        return;
                    }
                }
            }

            await next();
        }
    }
}
