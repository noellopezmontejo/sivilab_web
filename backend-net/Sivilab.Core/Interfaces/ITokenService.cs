using System.Collections.Generic;
using System.Security.Claims;
using Sivilab.Core.Entities;

namespace Sivilab.Core.Interfaces
{
    public interface ITokenService
    {
        string GenerateAccessToken(UsuarioActivo usuario, IEnumerable<string> roles);
        string GenerateRefreshToken();
        ClaimsPrincipal? GetPrincipalFromExpiredToken(string token);
    }
}
