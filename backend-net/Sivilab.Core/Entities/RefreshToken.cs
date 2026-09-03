using System;

namespace Sivilab.Core.Entities
{
    public class RefreshToken
    {
        public int Id { get; set; }
        public int UsuarioId { get; set; }
        public string UserType { get; set; } = null!;
        public string Token { get; set; } = null!;
        public DateTime FechaExpiracion { get; set; }
        public bool Revocado { get; set; }
        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    }
}
