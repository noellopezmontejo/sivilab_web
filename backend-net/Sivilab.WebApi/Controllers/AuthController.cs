using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;
using Sivilab.Core.Interfaces;
using Sivilab.Core.Services;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly ITokenService _tokenService;
        private readonly IEmailService _emailService;

        public AuthController(SivilabDbContext context, ITokenService tokenService, IEmailService emailService)
        {
            _context = context;
            _tokenService = tokenService;
            _emailService = emailService;
        }

        public class LoginRequest
        {
            public string UsernameOrEmail { get; set; } = null!;
            public string Password { get; set; } = null!;
            public string Type { get; set; } = null!; // INTERNAL, BUSCADOR, EMPRESA
        }

        public class RefreshRequest
        {
            public string AccessToken { get; set; } = null!;
            public string RefreshToken { get; set; } = null!;
        }

        [EnableRateLimiting("auth")]
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var usuario = await _context.UsuariosActivos
                .FirstOrDefaultAsync(u => (u.Username == request.UsernameOrEmail || u.Email == request.UsernameOrEmail) 
                                          && u.UserType == request.Type && u.Activo);

            if (usuario == null)
            {
                return Unauthorized(new { error = "Credenciales incorrectas o usuario inactivo" });
            }

            if (!VerifyPassword(request.Password, usuario.PasswordHash))
            {
                return Unauthorized(new { error = "Credenciales incorrectas" });
            }

            var roles = new List<string>();
            var userTasks = new List<string>();
            int? idRol = null;

            if (usuario.UserType == "INTERNAL")
            {
                var webAccess = await _context.AccesosWeb
                    .FirstOrDefaultAsync(aw => aw.Email == usuario.Email);
                if (webAccess != null && !string.IsNullOrEmpty(webAccess.Role))
                {
                    roles.Add(webAccess.Role);
                    if (webAccess.Role.Equals("Administrador", StringComparison.OrdinalIgnoreCase)) idRol = 1;
                    else if (webAccess.Role.Equals("Consejero_Concertador", StringComparison.OrdinalIgnoreCase)) idRol = 2;
                    else if (webAccess.Role.Equals("Consejero_Perfilamiento", StringComparison.OrdinalIgnoreCase) || webAccess.Role.Equals("CONSEJERO_PERFILAMIENTO", StringComparison.OrdinalIgnoreCase)) idRol = 3;
                    else if (webAccess.Role.Equals("Consejero_Coordinador", StringComparison.OrdinalIgnoreCase)) idRol = 4;
                    else if (webAccess.Role.Equals("Consejero_CallCenter", StringComparison.OrdinalIgnoreCase)) idRol = 5;
                    else if (webAccess.Role.Equals("Apoyo_Consejero", StringComparison.OrdinalIgnoreCase)) idRol = 6;
                    else if (webAccess.Role.Equals("Estadistica", StringComparison.OrdinalIgnoreCase)) idRol = 7;
                    else if (webAccess.Role.Equals("Consultor", StringComparison.OrdinalIgnoreCase) || webAccess.Role.Equals("CONSULTOR", StringComparison.OrdinalIgnoreCase)) idRol = 8;
                    else if (webAccess.Role.Contains("OSNE", StringComparison.OrdinalIgnoreCase)) idRol = 9;
                }
                else
                {
                    var urList = await _context.UsuarioRoles
                        .Include(ur => ur.Role)
                        .Where(ur => ur.UsuarioId == usuario.Id && ur.UserType == "INTERNAL")
                        .ToListAsync();
                    
                    roles.AddRange(urList.Select(ur => ur.Role.Nombre));

                    var mainRole = urList.FirstOrDefault();
                    if (mainRole != null)
                    {
                        idRol = mainRole.RoleId;
                    }
                }

                if (idRol.HasValue && idRol.Value > 0)
                {
                    using (var taskCommand = _context.Database.GetDbConnection().CreateCommand())
                    {
                        taskCommand.CommandText = "sp_ObtenerTareasPorRol";
                        taskCommand.CommandType = System.Data.CommandType.StoredProcedure;
                        taskCommand.Parameters.Add(new Microsoft.Data.SqlClient.SqlParameter("@IdRol", idRol.Value));

                        if (taskCommand.Connection.State != System.Data.ConnectionState.Open) await taskCommand.Connection.OpenAsync();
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
            else if (usuario.UserType == "BUSCADOR")
            {
                roles.Add("Buscador");
            }
            else if (usuario.UserType == "EMPRESA")
            {
                roles.Add("Empresa");
            }

            if (!roles.Any())
            {
                roles.Add("Buscador");
            }

            int? cveUnOperativa = null;
            if (usuario.UserType == "INTERNAL" && usuario.AsociadoId.HasValue)
            {
                var userEntity = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == usuario.AsociadoId.Value);
                if (userEntity != null)
                {
                    cveUnOperativa = userEntity.CveUnOperativa;
                }
            }

            var sessionId = Guid.NewGuid().ToString();
            Sivilab.WebApi.Services.SessionManager.SetSession(usuario.Id.ToString(), sessionId);

            var accessToken = _tokenService.GenerateAccessToken(usuario, roles, cveUnOperativa, sessionId);
            var refreshTokenString = _tokenService.GenerateRefreshToken();

            var tokenEntity = new RefreshToken
            {
                UsuarioId = usuario.Id,
                UserType = usuario.UserType,
                Token = refreshTokenString,
                FechaExpiracion = DateTime.UtcNow.AddDays(365),
                Revocado = false
            };

            _context.RefreshTokens.Add(tokenEntity);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                accessToken,
                refreshToken = refreshTokenString,
                user = new
                {
                    id = usuario.Id,
                    rol = roles.First().ToUpper(),
                    idRol = idRol,
                    nombre = usuario.Username,
                    email = usuario.Email,
                    tareas = userTasks
                }
            });
        }

        [HttpPost("refresh")]
        public async Task<IActionResult> Refresh([FromBody] RefreshRequest request)
        {
            try
            {
                var principal = _tokenService.GetPrincipalFromExpiredToken(request.AccessToken);
                if (principal == null)
                {
                    return BadRequest(new { error = "Token de acceso inválido" });
                }

                var idClaim = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                var typeClaim = principal.FindFirst("UserType")?.Value;

                if (string.IsNullOrEmpty(idClaim) || string.IsNullOrEmpty(typeClaim))
                {
                    return BadRequest(new { error = "Token de acceso inválido" });
                }

                int usuarioId = int.Parse(idClaim);

                var savedToken = await _context.RefreshTokens
                    .FirstOrDefaultAsync(t => t.Token == request.RefreshToken && 
                                              t.UsuarioId == usuarioId && 
                                              t.UserType == typeClaim && 
                                              !t.Revocado && 
                                              t.FechaExpiracion > DateTime.UtcNow);

                if (savedToken == null)
                {
                    return Unauthorized(new { error = "Refresh token inválido, expirado o revocado" });
                }

                savedToken.Revocado = true;
                _context.Entry(savedToken).State = EntityState.Modified;

                var usuario = await _context.UsuariosActivos
                    .FirstOrDefaultAsync(u => u.Id == usuarioId && u.UserType == typeClaim && u.Activo);

                if (usuario == null)
                {
                    return BadRequest(new { error = "Usuario no encontrado" });
                }

                var roles = new List<string>();
                if (usuario.UserType == "INTERNAL")
                {
                    roles = await _context.UsuarioRoles
                        .Where(ur => ur.UsuarioId == usuario.Id && ur.UserType == "INTERNAL")
                        .Select(ur => ur.Role.Nombre)
                        .ToListAsync();
                }
                else if (usuario.UserType == "BUSCADOR")
                {
                    roles.Add("Buscador");
                }
                else if (usuario.UserType == "EMPRESA")
                {
                    roles.Add("Empresa");
                }

                int? cveUnOperativa = null;
                if (usuario.UserType == "INTERNAL" && usuario.AsociadoId.HasValue)
                {
                    var userEntity = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == usuario.AsociadoId.Value);
                    if (userEntity != null)
                    {
                        cveUnOperativa = userEntity.CveUnOperativa;
                    }
                }

                var sessionId = principal.FindFirst("SessionId")?.Value 
                    ?? Sivilab.WebApi.Services.SessionManager.GetSession(usuario.Id.ToString());

                if (string.IsNullOrEmpty(sessionId))
                {
                    sessionId = Guid.NewGuid().ToString();
                    Sivilab.WebApi.Services.SessionManager.SetSession(usuario.Id.ToString(), sessionId);
                }

                var newAccessToken = _tokenService.GenerateAccessToken(usuario, roles, cveUnOperativa, sessionId);
                var newRefreshTokenString = _tokenService.GenerateRefreshToken();

                var newRefreshTokenEntity = new RefreshToken
                {
                    UsuarioId = usuario.Id,
                    UserType = usuario.UserType,
                    Token = newRefreshTokenString,
                    FechaExpiracion = DateTime.UtcNow.AddDays(365),
                    Revocado = false
                };

                _context.RefreshTokens.Add(newRefreshTokenEntity);
                await _context.SaveChangesAsync();

                return Ok(new
                {
                    accessToken = newAccessToken,
                    refreshToken = newRefreshTokenString
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout([FromBody] string refreshToken)
        {
            var tokenEntity = await _context.RefreshTokens
                .FirstOrDefaultAsync(t => t.Token == refreshToken);

            if (tokenEntity != null)
            {
                tokenEntity.Revocado = true;
                _context.Entry(tokenEntity).State = EntityState.Modified;
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = "Cierre de sesión exitoso" });
        }

        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (string Code, DateTime Expiry)> _otpStore 
            = new System.Collections.Concurrent.ConcurrentDictionary<string, (string Code, DateTime Expiry)>(StringComparer.OrdinalIgnoreCase);

        public class BuscadorOtpRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Curp { get; set; } = string.Empty;
        }

        public class BuscadorVerifyCodeRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Curp { get; set; } = string.Empty;
            public string Code { get; set; } = string.Empty;
        }

        [EnableRateLimiting("auth")]
        [HttpPost("buscador/request-code")]
        public async Task<IActionResult> RequestBuscadorCode([FromBody] BuscadorOtpRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Curp))
            {
                return BadRequest(new { error = "Se requiere Correo Electrónico y CURP." });
            }

            var cleanCurp = request.Curp.Trim().ToUpper();
            var cleanEmail = request.Email.Trim().ToLower();

            var seeker = await _context.Solicitantes
                .FirstOrDefaultAsync(s => s.Curp != null && s.Curp.Trim().ToUpper() == cleanCurp
                                       && (s.Email == null || s.Email.Trim() == "" || s.Email.Trim().ToLower() == cleanEmail));

            if (seeker == null)
            {
                // Try searching by CURP alone
                seeker = await _context.Solicitantes
                    .FirstOrDefaultAsync(s => s.Curp != null && s.Curp.Trim().ToUpper() == cleanCurp);
            }

            if (seeker == null)
            {
                var folio = $"SOL-{DateTime.Now:yyyyMMdd}-{cleanCurp.Substring(Math.Max(0, cleanCurp.Length - 4))}";
                await _context.Database.ExecuteSqlRawAsync(
                    "INSERT INTO Solicitante (Curp, Email, Nombre, Paterno, Materno, Fecha_Alta, Estatus, Folio) VALUES ({0}, {1}, 'Buscador', 'Registrado', 'SIVILAB', GETDATE(), 'A', {2})",
                    cleanCurp, cleanEmail, folio);

                seeker = await _context.Solicitantes
                    .FirstOrDefaultAsync(s => s.Curp != null && s.Curp.Trim().ToUpper() == cleanCurp);
            }

            // Update email if empty in DB
            if (seeker != null && string.IsNullOrWhiteSpace(seeker.Email))
            {
                await _context.Database.ExecuteSqlRawAsync(
                    "UPDATE Solicitante SET Email = {0} WHERE CveSolicitante = {1}",
                    cleanEmail, seeker.CveSolicitante);
                seeker.Email = cleanEmail;
            }

            var random = new Random();
            var code = random.Next(100000, 999999).ToString();
            var key = $"{cleanCurp}_{cleanEmail}";

            _otpStore[key] = (code, DateTime.UtcNow.AddMinutes(15));
            
            var subject = "Código de Acceso - Portal del Empleo";
            var body = $"<p>Hola,</p><p>Tu código de acceso es: <b>{code}</b></p><p>Este código expira en 15 minutos.</p>";

            bool isDemo = false;
            try
            {
                using (var conn = _context.Database.GetDbConnection())
                {
                    if (conn.State != System.Data.ConnectionState.Open) await conn.OpenAsync();
                    using (var cmd = conn.CreateCommand())
                    {
                        cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Obtener";
                        cmd.CommandType = System.Data.CommandType.StoredProcedure;
                        var pClave = cmd.CreateParameter();
                        pClave.ParameterName = "@Clave";
                        pClave.Value = "MODO_DEMO_CORREO";
                        cmd.Parameters.Add(pClave);

                        var result = await cmd.ExecuteScalarAsync();
                        if (result != null && result != DBNull.Value)
                        {
                            isDemo = result.ToString() == "1" || result.ToString().ToLower() == "true";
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
                await _emailService.EnviarCorreoAsync(seeker.Email, subject, body);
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
                    codeDemo = code,
                    email = seeker.Email,
                    curp = seeker.Curp,
                    seekerName = $"{seeker.Nombre} {seeker.Paterno} {seeker.Materno}".Trim()
                });
            }

            return Ok(new
            {
                message = "Código de verificación generado y enviado exitosamente al correo.",
                email = seeker.Email,
                curp = seeker.Curp,
                seekerName = $"{seeker.Nombre} {seeker.Paterno} {seeker.Materno}".Trim()
            });
        }

        [EnableRateLimiting("auth")]
        [HttpPost("buscador/verify-code")]
        public async Task<IActionResult> VerifyBuscadorCode([FromBody] BuscadorVerifyCodeRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Curp) || string.IsNullOrWhiteSpace(request.Code))
            {
                return BadRequest(new { error = "Se requiere Correo, CURP y Código de Verificación." });
            }

            var cleanCurp = request.Curp.Trim().ToUpper();
            var cleanEmail = request.Email.Trim().ToLower();
            var key = $"{cleanCurp}_{cleanEmail}";

            if (!_otpStore.TryGetValue(key, out var stored) || stored.Code != request.Code.Trim() || DateTime.UtcNow > stored.Expiry)
            {
                return BadRequest(new { error = "Código de verificación incorrecto o expirado." });
            }

            var seeker = await _context.Solicitantes
                .FirstOrDefaultAsync(s => s.Curp != null && s.Curp.Trim().ToUpper() == cleanCurp);

            if (seeker == null)
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }

            var usuario = new UsuarioActivo
            {
                Id = seeker.CveSolicitante,
                Username = seeker.Curp,
                Email = seeker.Email ?? $"{seeker.Curp}@buscador.sivilab.gob.mx",
                UserType = "BUSCADOR",
                Activo = true
            };

            var roles = new List<string> { "Buscador" };
            var accessToken = _tokenService.GenerateAccessToken(usuario, roles, null);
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

            _otpStore.TryRemove(key, out _);

            return Ok(new
            {
                accessToken = accessToken,
                refreshToken = refreshTokenString,
                user = new
                {
                    id = usuario.Id,
                    username = usuario.Username,
                    email = usuario.Email,
                    userType = "BUSCADOR",
                    roles = roles
                },
                seekerProfile = new
                {
                    cveSolicitante = seeker.CveSolicitante,
                    id = seeker.CveSolicitante,
                    nombre = seeker.Nombre,
                    paterno = seeker.Paterno,
                    materno = seeker.Materno,
                    curp = seeker.Curp,
                    email = seeker.Email,
                    folio = seeker.Folio ?? seeker.CveSolicitante.ToString()
                }
            });
        }

        private bool VerifyPassword(string enteredPassword, string storedHash)
        {
            if (enteredPassword == storedHash) return true;

            using (var sha = SHA256.Create())
            {
                var bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(enteredPassword));
                var sb = new StringBuilder();
                foreach (var b in bytes)
                {
                    sb.Append(b.ToString("x2"));
                }
                var enteredHash = sb.ToString();
                if (enteredHash.Equals(storedHash, StringComparison.OrdinalIgnoreCase)) return true;
            }

            return false;
        }
    }
}
