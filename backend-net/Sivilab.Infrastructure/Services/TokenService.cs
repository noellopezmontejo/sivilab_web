using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Sivilab.Core.Entities;
using Sivilab.Core.Interfaces;

namespace Sivilab.Infrastructure.Services
{
    public class TokenService : ITokenService
    {
        private readonly IConfiguration _config;

        public TokenService(IConfiguration config)
        {
            _config = config;
        }

        public string GenerateAccessToken(UsuarioActivo usuario, IEnumerable<string> roles, int? cveUnOperativa = null, string? sessionId = null)
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
                new Claim(ClaimTypes.Name, usuario.Username),
                new Claim(ClaimTypes.Email, usuario.Email),
                new Claim("UserType", usuario.UserType)
            };

            if (usuario.AsociadoId.HasValue)
            {
                claims.Add(new Claim("AsociadoId", usuario.AsociadoId.Value.ToString()));
            }

            if (cveUnOperativa.HasValue)
            {
                claims.Add(new Claim("CveUnOperativa", cveUnOperativa.Value.ToString()));
            }

            if (!string.IsNullOrEmpty(sessionId))
            {
                claims.Add(new Claim("SessionId", sessionId));
            }

            foreach (var role in roles)
            {
                claims.Add(new Claim(ClaimTypes.Role, role));
                if (string.Equals(role, "Administrador", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "1"));
                else if (string.Equals(role, "Consejero_Concertador", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "2"));
                else if (string.Equals(role, "Consejero_Perfilamiento", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "3"));
                else if (string.Equals(role, "Consejero_Coordinador", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "4"));
                else if (string.Equals(role, "Consejero_CallCenter", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "5"));
                else if (string.Equals(role, "Apoyo_Consejero", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "6"));
                else if (string.Equals(role, "Estadistica", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "7"));
                else if (string.Equals(role, "Consultor", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "8"));
                else if (role != null && role.Contains("OSNE", StringComparison.OrdinalIgnoreCase)) claims.Add(new Claim("idRol", "9"));
            }

            var secretKey = _config["Jwt:Secret"] ?? "SivilabSuperSecretSecurityKey2026!!!";
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var expiryMinutesStr = _config["Jwt:ExpiryMinutes"];
            double expiryMinutes = !string.IsNullOrEmpty(expiryMinutesStr) && double.TryParse(expiryMinutesStr, out var parsed) && parsed > 0
                ? parsed
                : 525600; // 365 días por defecto

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"] ?? "Sivilab",
                audience: _config["Jwt:Audience"] ?? "SivilabPortal",
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(expiryMinutes),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public string GenerateRefreshToken()
        {
            var randomNumber = new byte[64];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(randomNumber);
            return Convert.ToBase64String(randomNumber);
        }

        public ClaimsPrincipal? GetPrincipalFromExpiredToken(string token)
        {
            var secretKey = _config["Jwt:Secret"] ?? "SivilabSuperSecretSecurityKey2026!!!";
            var tokenValidationParameters = new TokenValidationParameters
            {
                ValidateAudience = false,
                ValidateIssuer = false,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
                ValidateLifetime = false // No validar expiración
            };

            var tokenHandler = new JwtSecurityTokenHandler();
            var principal = tokenHandler.ValidateToken(token, tokenValidationParameters, out SecurityToken securityToken);
            
            if (securityToken is not JwtSecurityToken jwtSecurityToken || 
                !jwtSecurityToken.Header.Alg.Equals(SecurityAlgorithms.HmacSha256, StringComparison.InvariantCultureIgnoreCase))
            {
                throw new SecurityTokenException("Token inválido");
            }

            return principal;
        }
    }
}
