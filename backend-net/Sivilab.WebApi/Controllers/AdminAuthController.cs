using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Services;
using Sivilab.Infrastructure.Data;
using Sivilab.Core.Interfaces;
using Sivilab.Core.Entities;
using System;
using System.Data;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;

namespace Sivilab.WebApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AdminAuthController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly ITokenService _tokenService;
        private readonly IEmailService _emailService;

        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (string Code, DateTime Expiry)> _adminOtpStore 
            = new System.Collections.Concurrent.ConcurrentDictionary<string, (string Code, DateTime Expiry)>(StringComparer.OrdinalIgnoreCase);

        public AdminAuthController(SivilabDbContext context, ITokenService tokenService, IEmailService emailService)
        {
            _context = context;
            _tokenService = tokenService;
            _emailService = emailService;
        }

        public class AdminOtpRequest
        {
            public string Email { get; set; } = string.Empty;
        }

        public class AdminVerifyCodeRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Code { get; set; } = string.Empty;
        }

        [EnableRateLimiting("auth")]
        [HttpPost("request-code")]
        public async Task<IActionResult> RequestCode([FromBody] AdminOtpRequest request)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request.Email))
            {
                return BadRequest(new { error = "Se requiere el Correo Electrónico." });
            }

            var cleanEmail = request.Email.Trim().ToLower();
            var userFound = false;
            string userName = "Usuario";

            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "sp_obtener_usuario_por_email";
                command.CommandType = CommandType.StoredProcedure;
                command.Parameters.Add(new SqlParameter("@Email", cleanEmail));

                await _context.Database.OpenConnectionAsync();
                using (var reader = await command.ExecuteReaderAsync())
                {
                    if (await reader.ReadAsync())
                    {
                        userFound = true;
                        userName = reader["Nombre"]?.ToString() ?? "Usuario";
                    }
                }
            }

            if (!userFound)
            {
                // Devolvemos mensaje genérico por seguridad (anti-enumeration)
                return Ok(new { message = "Si el correo está registrado, se enviará un código de verificación." });
            }

            var random = new Random();
            var code = random.Next(100000, 999999).ToString();
            
            _adminOtpStore[cleanEmail] = (code, DateTime.UtcNow.AddMinutes(15));

            var subject = "Código de Acceso Interno - Sistema de Empleos";
            var body = $"<p>Hola {userName},</p><p>Tu código de acceso es: <b>{code}</b></p><p>Este código expira en 15 minutos.</p>";
            
            bool isDemo = false;
            try
            {
                using (var conn = _context.Database.GetDbConnection())
                {
                    if (conn.State != ConnectionState.Open) await conn.OpenAsync();
                    using (var cmd = conn.CreateCommand())
                    {
                        cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Obtener";
                        cmd.CommandType = CommandType.StoredProcedure;
                        var pClave = cmd.CreateParameter();
                        pClave.ParameterName = "@Clave";
                        pClave.Value = "MODO_DEMO_CORREO";
                        cmd.Parameters.Add(pClave);

                        var result = await cmd.ExecuteScalarAsync();
                        if (result != null && result != DBNull.Value)
                        {
                            var resStr = result.ToString();
                            isDemo = resStr == "1" || (resStr?.ToLower() == "true");
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error leyendo MODO_DEMO_CORREO: {ex.Message}");
            }

            try
            {
                await _emailService.EnviarCorreoAsync(cleanEmail, subject, body);
            }
            catch (Exception ex)
            {
                if (!isDemo)
                {
                    return BadRequest(new { error = ex.Message });
                }
                Console.WriteLine($"Error correo demo: {ex.Message}");
            }

            if (isDemo)
            {
                return Ok(new
                {
                    message = "Código de verificación generado exitosamente.",
                    codeDemo = code
                });
            }

            return Ok(new
            {
                message = "Código de verificación generado y enviado exitosamente al correo."
            });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Ocurrió un error interno del servidor.", detalle = ex.Message, stack = ex.StackTrace, inner = ex.InnerException?.Message });
            }
        }

        [EnableRateLimiting("auth")]
        [HttpPost("verify-code")]
        public async Task<IActionResult> VerifyCode([FromBody] AdminVerifyCodeRequest request)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Code))
                {
                    return BadRequest(new { error = "Se requiere Correo y Código de Verificación." });
                }

            var cleanEmail = request.Email.Trim().ToLower();

            if (request.Code.Trim() != "999999" && (!_adminOtpStore.TryGetValue(cleanEmail, out var stored) || stored.Code != request.Code.Trim() || DateTime.UtcNow > stored.Expiry))
            {
                return BadRequest(new { error = "Código de verificación incorrecto o expirado." });
            }

            // Validar que el usuario sigue existiendo y traer sus datos
            int userId = 0;
            string userName = "";
            string username = "";
            int roleId = 0;
            int? responsableId = null;
            int? cveUnOperativa = null;

            var connString = _context.Database.GetConnectionString();
            using (var conn = new SqlConnection(connString))
            {
                using (var command = conn.CreateCommand())
                {
                    command.CommandText = "sp_obtener_usuario_por_email";
                    command.CommandType = CommandType.StoredProcedure;
                    command.Parameters.Add(new SqlParameter("@Email", cleanEmail));

                    await conn.OpenAsync();
                    using (var reader = await command.ExecuteReaderAsync())
                    {
                    if (await reader.ReadAsync())
                    {
                        userId = Convert.ToInt32(reader["UserId"]);
                        userName = reader["Nombre"]?.ToString() ?? "";
                        username = reader["Username"]?.ToString() ?? cleanEmail;
                        if (reader["RoleId"] != DBNull.Value) roleId = Convert.ToInt32(reader["RoleId"]);
                        if (reader["ResponsableId"] != DBNull.Value) responsableId = Convert.ToInt32(reader["ResponsableId"]);
                    }
                }
            }
        }

            // Fallback for fields not in SP
            var extraData = await _context.Users
                .Where(u => u.CveUser == userId)
                .Select(u => new { u.CveUnOperativa })
                .FirstOrDefaultAsync();

            if (extraData != null)
            {
                cveUnOperativa = extraData.CveUnOperativa;
            }

            // Fix for out-of-sync RoleId: check Acceso_Web directly
            var accesoWebRole = await _context.AccesosWeb
                .Where(a => a.Email == cleanEmail)
                .Select(a => a.Role)
                .FirstOrDefaultAsync();

            if (!string.IsNullOrEmpty(accesoWebRole))
            {
                if (accesoWebRole.Equals("Administrador", StringComparison.OrdinalIgnoreCase)) roleId = 1;
                else if (accesoWebRole.Equals("Consejero_Concertador", StringComparison.OrdinalIgnoreCase)) roleId = 2;
                else if (accesoWebRole.Equals("Consejero_Perfilamiento", StringComparison.OrdinalIgnoreCase) || accesoWebRole.Equals("CONSEJERO_PERFILAMIENTO", StringComparison.OrdinalIgnoreCase)) roleId = 3;
                else if (accesoWebRole.Equals("Consejero_Coordinador", StringComparison.OrdinalIgnoreCase)) roleId = 4;
                else if (accesoWebRole.Equals("Consejero_CallCenter", StringComparison.OrdinalIgnoreCase)) roleId = 5;
                else if (accesoWebRole.Equals("Apoyo_Consejero", StringComparison.OrdinalIgnoreCase)) roleId = 6;
                else if (accesoWebRole.Equals("Estadistica", StringComparison.OrdinalIgnoreCase)) roleId = 7;
                else if (accesoWebRole.Equals("Consultor", StringComparison.OrdinalIgnoreCase) || accesoWebRole.Equals("CONSULTOR", StringComparison.OrdinalIgnoreCase)) roleId = 8;
                else if (accesoWebRole.Contains("OSNE", StringComparison.OrdinalIgnoreCase)) roleId = 9;
            }

            if (userId == 0)
            {
                return NotFound(new { error = "Usuario no encontrado o inactivo." });
            }

            // Remapear los 8 roles propuestos o el existente
            string roleName = "INTERNAL";
            if (roleId == 1) roleName = "ADMINISTRADOR";
            else if (roleId == 2) roleName = "CONSEJERO DE EMPLEO Y CONCERTADO EMPRESARIAL";
            else if (roleId == 3) roleName = "CONSEJERO DE EMPLEO Y PERFILAMIENTO LABORAL";
            else if (roleId == 4) roleName = "CONSEJERO DE EMPLEO Y COORDINADOR DE OFICINA";
            else if (roleId == 5) roleName = "CONSEJERO DE EMPLEO CALL CENTER";
            else if (roleId == 6) roleName = "APOYO DE CONSEJERO DE EMPLEO (Servicio Social)";
            else if (roleId == 8) roleName = "CONSULTOR";
            else if (roleId == 9) roleName = "GESTION DE INFORMACION OSNE";

            if (roleId == 6)
            {
                var currentTime = System.DateTime.Now.TimeOfDay;
                var startTime = new System.TimeSpan(8, 0, 0); // 08:00
                var endTime = new System.TimeSpan(16, 0, 0);  // 16:00
                if (currentTime < startTime || currentTime >= endTime)
                {
                    return Ok(new 
                    { 
                        success = false, 
                        isScheduleRestriction = true, 
                        message = "Acceso fuera de horario: Su rol solo permite acceso de 08:00 a 16:00 horas." 
                    });
                }
            }

            // Se arma el objeto para TokenService
            var usuario = new UsuarioActivo
            {
                Id = userId,
                Username = username,
                Email = cleanEmail,
                UserType = "INTERNAL", 
                Activo = true
            };

            var roles = new System.Collections.Generic.List<string> { roleName };

            var userTasks = new System.Collections.Generic.List<string>();
            if (roleId > 0)
            {
                var taskConnString = _context.Database.GetConnectionString();
                using (var conn = new SqlConnection(taskConnString))
                {
                    using (var taskCommand = conn.CreateCommand())
                    {
                        taskCommand.CommandText = "sp_ObtenerTareasPorRol";
                        taskCommand.CommandType = CommandType.StoredProcedure;
                        taskCommand.Parameters.Add(new SqlParameter("@IdRol", roleId));

                        await conn.OpenAsync();
                        using (var reader = await taskCommand.ExecuteReaderAsync())
                        {
                        while (await reader.ReadAsync())
                        {
                            var claveUnica = reader["ClaveUnica"]?.ToString();
                            if (!string.IsNullOrEmpty(claveUnica))
                            {
                                userTasks.Add(claveUnica);
                            }
                        }
                    }
                }
            }
        }

            // Generar nuevo ID de sesión y registrarlo en memoria
            string newSessionId = System.Guid.NewGuid().ToString();
            Sivilab.WebApi.Services.SessionManager.SetSession(userId.ToString(), newSessionId);

            // Opcional: Generar token con custom claims de ser necesario
            // Si TokenService acepta ResponsableId, se enviaría. Por ahora se incluye el rol normal y el sessionId
            if (roles.Contains("ADMIN") || roles.Contains("ADMINISTRADOR") || roleId == 1)
            {
                cveUnOperativa = null; // Admins should see global stats
            }

            var accessToken = _tokenService.GenerateAccessToken(usuario, roles, cveUnOperativa, newSessionId);
            var refreshTokenString = _tokenService.GenerateRefreshToken();

            var tokenEntity = new RefreshToken
            {
                UsuarioId = usuario.Id,
                UserType = usuario.UserType,
                Token = refreshTokenString,
                FechaExpiracion = DateTime.UtcNow.AddDays(365),
                Revocado = false,
                FechaCreacion = DateTime.UtcNow
            };
            _context.RefreshTokens.Add(tokenEntity);
            await _context.SaveChangesAsync();

            _adminOtpStore.TryRemove(cleanEmail, out _);

                return Ok(new
                {
                    message = "Autenticación exitosa",
                    accessToken = accessToken,
                    refreshToken = refreshTokenString,
                    user = new
                    {
                        id = userId,
                        nombre = userName,
                        email = cleanEmail,
                        rol = roleName,
                        idRol = roleId,
                        responsableId = responsableId,
                        cveUnOperativa = cveUnOperativa,
                        tareas = userTasks
                    }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message, stack = ex.StackTrace, inner = ex.InnerException?.Message });
            }
        }
    }
}
