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
            // Se mantiene la sesión activa en el navegador mientras el token JWT sea válido.
            // Para permitir persistencia continua en el mismo navegador sin expulsiones por múltiples pestañas,
            // recargas o reinicios de AppPool, se permite el paso normal.
            await next();
        }
    }
}
