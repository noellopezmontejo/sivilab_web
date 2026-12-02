using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class UsuariosController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public UsuariosController(SivilabDbContext context)
        {
            _context = context;
        }

        // Requests / DTOs
        public class MigrarUsuarioRequest
        {
            public string Email { get; set; } = null!;
            public string Role { get; set; } = null!;
            public string Nombre { get; set; } = null!;
            public string? Paterno { get; set; }
            public string? Materno { get; set; }
            public int? SupervisorId { get; set; }
            public int? CveUnOperativa { get; set; }
        }
    public class UpdateUserRequest
    {
        public string Email { get; set; } = null!;
        public string Role { get; set; } = null!;
        public string Nombre { get; set; } = null!;
        public string? Paterno { get; set; }
        public string? Materno { get; set; }
        public int? SupervisorId { get; set; }
        public int? CveUnOperativa { get; set; }
    }

    public class CreateUserRequest
    {
        public string Username { get; set; } = null!;
        public string Password { get; set; } = null!;
        public string Nombre { get; set; } = null!;
        public string? Paterno { get; set; }
        public string? Materno { get; set; }
        public string Email { get; set; } = null!;
        public string UserType { get; set; } = null!; // INTERNAL, BUSCADOR, EMPRESA
        public string Role { get; set; } = null!; // Administrador, Consejero, Estadistica, Empresa, Buscador
        public int? SupervisorId { get; set; }
        public int? CveUnOperativa { get; set; }
    }

        public class ToggleStatusRequest
        {
            public bool Activo { get; set; }
        }

        public class ResetPasswordRequest
        {
            public string NewPassword { get; set; } = null!;
        }

        [HttpGet]
        public async Task<IActionResult> GetUsuarios()
        {
            // Verify if caller is Admin or System Operator
            // In a production app, we would use [Authorize(Roles = "Administrador")]
            // For flexibility in development, we allow reading for internal roles.
            
            var accesos = await _context.AccesosWeb.ToListAsync();
            var users = await _context.Users.ToListAsync();

            var internalUsers = users.Select(u =>
            {
                var a = accesos.FirstOrDefault(x =>
                    (!string.IsNullOrEmpty(x.UserName) && !string.IsNullOrEmpty(u.UserName) && x.UserName.Trim().Equals(u.UserName.Trim(), StringComparison.OrdinalIgnoreCase)) ||
                    (!string.IsNullOrEmpty(x.Email) && !string.IsNullOrEmpty(u.Email) && x.Email.Trim().Equals(u.Email.Trim(), StringComparison.OrdinalIgnoreCase)));

                var paterno = a != null && !string.IsNullOrWhiteSpace(a.Paterrno) ? a.Paterrno.Trim() : "";
                var materno = a != null && !string.IsNullOrWhiteSpace(a.Materno) ? a.Materno.Trim() : "";
                var nombreA = a != null && !string.IsNullOrWhiteSpace(a.Nombre) ? a.Nombre.Trim() : "";
                var uNombre = u.Nombre?.Trim() ?? "";

                string nombreCompleto;
                if (!string.IsNullOrWhiteSpace(paterno) || !string.IsNullOrWhiteSpace(materno))
                {
                    var baseNombre = !string.IsNullOrWhiteSpace(nombreA) ? nombreA : uNombre;
                    var apellidos = string.Join(" ", new[] { paterno, materno }.Where(s => !string.IsNullOrWhiteSpace(s))).Trim();

                    if (!string.IsNullOrWhiteSpace(paterno) && baseNombre.IndexOf(paterno, StringComparison.OrdinalIgnoreCase) >= 0)
                    {
                        nombreCompleto = baseNombre;
                    }
                    else
                    {
                        nombreCompleto = $"{baseNombre} {apellidos}".Trim();
                    }
                }
                else
                {
                    nombreCompleto = !string.IsNullOrWhiteSpace(uNombre) ? uNombre : (!string.IsNullOrWhiteSpace(nombreA) ? nombreA : u.UserName);
                }

                return new
                {
                    id = u.CveUser,
                    username = u.UserName,
                    email = u.Email ?? (a?.Email ?? ""),
                    nombre = nombreCompleto.ToUpperInvariant(),
                    paterno = paterno.ToUpperInvariant(),
                    materno = materno.ToUpperInvariant(),
                    supervisorId = u.CveConsejero,
                    cveUnOperativa = u.CveUnOperativa,
                    userType = "INTERNAL",
                    role = a != null && !string.IsNullOrWhiteSpace(a.Role) ? a.Role : (!string.IsNullOrWhiteSpace(u.Rol) ? u.Rol : "Consejero"),
                    activo = u.Activo == 1,
                    needsMigration = a == null || string.IsNullOrWhiteSpace(u.Email)
                };
            }).ToList();

            var externalUsers = accesos
                .Where(a => a.Role == "Buscador" || a.Role == "Candidato" || a.Role == "Empresa")
                .Select(a =>
                {
                    var paterno = a.Paterrno?.Trim() ?? "";
                    var materno = a.Materno?.Trim() ?? "";
                    var nombreA = a.Nombre?.Trim() ?? "";
                    var nombreCompleto = string.Join(" ", new[] { nombreA, paterno, materno }.Where(s => !string.IsNullOrWhiteSpace(s))).Trim();

                    return new
                    {
                        id = a.CveAccesoWeb,
                        username = a.UserName ?? a.Curp ?? "",
                        email = a.Email ?? "",
                        nombre = (!string.IsNullOrWhiteSpace(nombreCompleto) ? nombreCompleto : (a.UserName ?? "")).ToUpperInvariant(),
                        paterno = paterno.ToUpperInvariant(),
                        materno = materno.ToUpperInvariant(),
                        supervisorId = (int?)null,
                        cveUnOperativa = (int?)null,
                        userType = a.Role == "Empresa" ? "EMPRESA" : "BUSCADOR",
                        role = a.Role ?? "Buscador",
                        activo = a.Activo == null || a.Activo.Value,
                        needsMigration = false
                    };
                })
                .ToList();

            var result = internalUsers.Concat(externalUsers).ToList();
            return Ok(result);
        }

        [HttpPost]
        public async Task<IActionResult> CreateUsuario([FromBody] CreateUserRequest request)
        {
            if (string.IsNullOrEmpty(request.Username) || string.IsNullOrEmpty(request.Password))
            {
                return BadRequest(new { error = "Usuario y contraseña son requeridos." });
            }

            var type = request.UserType.ToUpper();

            // Check if username/email already exists in vw_UsuariosActivos
            var exists = await _context.UsuariosActivos
                .AnyAsync(u => u.Username == request.Username || u.Email == request.Email);

            if (exists)
            {
                return BadRequest(new { error = "El nombre de usuario o correo electrónico ya está registrado." });
            }

            string passwordHash = ComputeHash(request.Password);
            string legacyPassword = request.Password.Length > 15 ? request.Password.Substring(0, 15) : request.Password;

            var reqNombre = request.Nombre?.Trim().ToUpperInvariant() ?? "";
            var reqPaterno = request.Paterno?.Trim().ToUpperInvariant() ?? "";
            var reqMaterno = request.Materno?.Trim().ToUpperInvariant() ?? "";
            var fullReqNombre = string.Join(" ", new[] { reqNombre, reqPaterno, reqMaterno }.Where(s => !string.IsNullOrWhiteSpace(s))).Trim();

            static string Trunc(string? s, int max) =>
                string.IsNullOrEmpty(s) ? string.Empty : (s.Length <= max ? s : s.Substring(0, max));

            if (type == "INTERNAL")
            {
                // 1. Create in Users table (respetando longitudes máximas de columnas legacy)
                var newUser = new User
                {
                    UserName = Trunc(request.Username.Trim(), 20),
                    Password = Trunc(legacyPassword, 15),
                    Nombre = Trunc(fullReqNombre, 50),
                    Email = Trunc(request.Email?.Trim(), 100),
                    Activo = 1,
                    Rol = Trunc(request.Role?.Trim(), 20),
                    CveConsejero = request.SupervisorId,
                    CveUnOperativa = request.CveUnOperativa
                };

                _context.Users.Add(newUser);
                await _context.SaveChangesAsync();

                // 2. Create in Acceso_Web table for login validation, linked by Email
                var newAcceso = new AccesoWeb
                {
                    Curp = "",
                    Nombre = Trunc(reqNombre, 100),
                    Paterrno = Trunc(reqPaterno, 100),
                    Materno = Trunc(reqMaterno, 100),
                    UserName = Trunc(request.Username.Trim(), 100),
                    Email = Trunc(request.Email?.Trim(), 100),
                    PasswordHash = passwordHash,
                    IsEmailConfirmed = true,
                    ConfirmationCode = "123456",
                    Role = Trunc(request.Role?.Trim(), 50),
                    Activo = true
                };

                _context.AccesosWeb.Add(newAcceso);
                await _context.SaveChangesAsync();

                // 3. Assign role mapping in UsuarioRoles (optional, for backward compatibility)
                var systemRole = await _context.Roles.FirstOrDefaultAsync(r => r.Nombre == request.Role);
                if (systemRole != null)
                {
                    var userRole = new UsuarioRole
                    {
                        UsuarioId = newUser.CveUser,
                        UserType = "INTERNAL",
                        RoleId = systemRole.Id
                    };
                    _context.UsuarioRoles.Add(userRole);
                    await _context.SaveChangesAsync();
                }
            }
            else
            {
                // External user (Buscador or Empresa)
                var newAcceso = new AccesoWeb
                {
                    Curp = type == "BUSCADOR" ? Trunc(request.Username.Trim(), 18) : "",
                    Nombre = Trunc(request.Nombre?.Trim(), 100),
                    Paterrno = Trunc(request.Paterno?.Trim(), 100),
                    Materno = Trunc(request.Materno?.Trim(), 100),
                    UserName = Trunc(request.Username.Trim(), 100),
                    Email = Trunc(request.Email?.Trim(), 100),
                    PasswordHash = passwordHash,
                    IsEmailConfirmed = true,
                    ConfirmationCode = "123456",
                    Role = Trunc(request.Role?.Trim(), 50),
                    Activo = true
                };

                _context.AccesosWeb.Add(newAcceso);
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = "Usuario registrado exitosamente." });
        }

        [HttpPut("legacy/{id}/migrar")]
        public async Task<IActionResult> MigrarUsuario(int id, [FromBody] MigrarUsuarioRequest request)
        {
            if (string.IsNullOrEmpty(request.Email) || string.IsNullOrEmpty(request.Role))
            {
                return BadRequest(new { error = "Email y Rol son obligatorios." });
            }

            var pId = new SqlParameter("@CveUser", id);
            var pEmail = new SqlParameter("@Email", request.Email);
            var pRole = new SqlParameter("@Role", request.Role);
            var pPasswordHash = new SqlParameter("@PasswordHash", ComputeHash("Sivilab2024!"));
            var pSupervisorId = new SqlParameter("@SupervisorId", (object?)request.SupervisorId ?? DBNull.Value);
            var pCveUnOperativa = new SqlParameter("@CveUnOperativa", (object?)request.CveUnOperativa ?? DBNull.Value);
            var pNombre = new SqlParameter("@Nombre", (object?)request.Nombre ?? DBNull.Value);
            var pPaterno = new SqlParameter("@Paterno", (object?)request.Paterno ?? DBNull.Value);
            var pMaterno = new SqlParameter("@Materno", (object?)request.Materno ?? DBNull.Value);
            var pMensajeError = new SqlParameter("@MensajeError", SqlDbType.NVarChar, -1)
            {
                Direction = ParameterDirection.Output
            };

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_MigrarUsuario @CveUser, @Email, @Role, @PasswordHash, @SupervisorId, @CveUnOperativa, @Nombre, @Paterno, @Materno, @MensajeError OUTPUT",
                pId, pEmail, pRole, pPasswordHash, pSupervisorId, pCveUnOperativa, pNombre, pPaterno, pMaterno, pMensajeError
            );

            string errorMessage = (pMensajeError.Value as string) ?? "";
            
            if (!string.IsNullOrEmpty(errorMessage))
            {
                if (errorMessage.Contains("no encontrado"))
                    return NotFound(new { error = errorMessage });
                else
                    return BadRequest(new { error = errorMessage });
            }

            return Ok(new { message = "Usuario migrado y actualizado exitosamente." });
        }

        [HttpPut("{userType}/{id}")]
        public async Task<IActionResult> UpdateUsuario(string userType, int id, [FromBody] UpdateUserRequest request)
        {
            var type = userType.ToUpper();

            var reqNombre = request.Nombre?.Trim().ToUpperInvariant() ?? "";
            var reqPaterno = request.Paterno?.Trim().ToUpperInvariant() ?? "";
            var reqMaterno = request.Materno?.Trim().ToUpperInvariant() ?? "";

            if (type == "INTERNAL")
            {
                var pId = new SqlParameter("@Id", id);
                var pUserType = new SqlParameter("@UserType", type);
                var pEmail = new SqlParameter("@Email", request.Email);
                var pRole = new SqlParameter("@Role", request.Role);
                var pSupervisorId = new SqlParameter("@SupervisorId", (object?)request.SupervisorId ?? DBNull.Value);
                var pNombre = new SqlParameter("@Nombre", reqNombre);
                var pPaterno = new SqlParameter("@Paterno", !string.IsNullOrEmpty(reqPaterno) ? (object)reqPaterno : DBNull.Value);
                var pMaterno = new SqlParameter("@Materno", !string.IsNullOrEmpty(reqMaterno) ? (object)reqMaterno : DBNull.Value);
                var pCveUnOperativa = new SqlParameter("@CveUnOperativa", (object?)request.CveUnOperativa ?? DBNull.Value);
                var pMensajeError = new SqlParameter("@MensajeError", SqlDbType.NVarChar, -1)
                {
                    Direction = ParameterDirection.Output
                };

                await _context.Database.ExecuteSqlRawAsync(
                    "EXEC sp_ActualizarUsuario @Id, @UserType, @Email, @Role, @SupervisorId, @Nombre, @Paterno, @Materno, @CveUnOperativa, @MensajeError OUTPUT",
                    pId, pUserType, pEmail, pRole, pSupervisorId, pNombre, pPaterno, pMaterno, pCveUnOperativa, pMensajeError
                );

                string errorMessage = (pMensajeError.Value as string) ?? "";
                
                if (!string.IsNullOrEmpty(errorMessage))
                {
                    if (errorMessage.Contains("no encontrado"))
                        return NotFound(new { error = errorMessage });
                    else
                        return BadRequest(new { error = errorMessage });
                }
            }
            else
            {
                var acceso = await _context.AccesosWeb.FirstOrDefaultAsync(a => a.CveAccesoWeb == id);
                if (acceso == null)
                {
                    return NotFound(new { error = "Usuario externo no encontrado." });
                }

                if (await _context.AccesosWeb.AnyAsync(a => a.Email == request.Email && a.CveAccesoWeb != id))
                {
                    return BadRequest(new { error = "El correo ya está en uso por otra cuenta web." });
                }

                acceso.Email = request.Email;
                acceso.Role = request.Role;
                acceso.Nombre = reqNombre;
                acceso.Paterrno = reqPaterno;
                acceso.Materno = reqMaterno;

                _context.Entry(acceso).State = EntityState.Modified;
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = "Usuario actualizado exitosamente." });
        }

        [HttpPut("{userType}/{id}/status")]
        public async Task<IActionResult> ToggleStatus(string userType, int id, [FromBody] ToggleStatusRequest request)
        {
            var type = userType.ToUpper();
            if (type == "INTERNAL")
            {
                var user = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == id);
                if (user == null)
                {
                    return NotFound(new { error = "Usuario interno no encontrado." });
                }
                user.Activo = request.Activo ? 1 : 0;
                _context.Entry(user).State = EntityState.Modified;
            }
            else
            {
                var acceso = await _context.AccesosWeb.FirstOrDefaultAsync(a => a.CveAccesoWeb == id);
                if (acceso == null)
                {
                    return NotFound(new { error = "Usuario externo no encontrado." });
                }
                acceso.Activo = request.Activo;
                _context.Entry(acceso).State = EntityState.Modified;
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Estatus de usuario actualizado." });
        }

        [HttpPost("{userType}/{id}/reset-password")]
        public async Task<IActionResult> ResetPassword(string userType, int id, [FromBody] ResetPasswordRequest request)
        {
            if (string.IsNullOrEmpty(request.NewPassword))
            {
                return BadRequest(new { error = "La nueva contraseña es requerida." });
            }

            var type = userType.ToUpper();
            string passwordHash = ComputeHash(request.NewPassword);
            string legacyPassword = request.NewPassword.Length > 15 ? request.NewPassword.Substring(0, 15) : request.NewPassword;

            if (type == "INTERNAL")
            {
                var user = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == id);
                if (user == null)
                {
                    return NotFound(new { error = "Usuario interno no encontrado." });
                }
                user.Password = legacyPassword;
                _context.Entry(user).State = EntityState.Modified;

                // Also update password in Acceso_Web using Email linkage
                if (!string.IsNullOrEmpty(user.Email))
                {
                    var acceso = await _context.AccesosWeb.FirstOrDefaultAsync(a => a.Email == user.Email);
                    if (acceso != null)
                    {
                        acceso.PasswordHash = passwordHash;
                        _context.Entry(acceso).State = EntityState.Modified;
                    }
                }
            }
            else
            {
                var acceso = await _context.AccesosWeb.FirstOrDefaultAsync(a => a.CveAccesoWeb == id);
                if (acceso == null)
                {
                    return NotFound(new { error = "Usuario externo no encontrado." });
                }
                acceso.PasswordHash = passwordHash;
                _context.Entry(acceso).State = EntityState.Modified;
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Contraseña restablecida exitosamente." });
        }

        private string ComputeHash(string password)
        {
            using (var sha = System.Security.Cryptography.SHA256.Create())
            {
                var bytes = sha.ComputeHash(System.Text.Encoding.UTF8.GetBytes(password));
                var sb = new System.Text.StringBuilder();
                foreach (var b in bytes)
                {
                    sb.Append(b.ToString("x2"));
                }
                return sb.ToString();
            }
        }
    }
}
