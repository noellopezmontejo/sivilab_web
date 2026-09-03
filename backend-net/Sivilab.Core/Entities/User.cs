using System;

namespace Sivilab.Core.Entities
{
    public class User
    {
        public int CveUser { get; set; }
        public string UserName { get; set; } = null!;
        public string Password { get; set; } = null!;
        public string? Nombre { get; set; }
        public int? Activo { get; set; }
        public string? Email { get; set; }
        public string? Rol { get; set; }
        public int? CveUnOperativa { get; set; }
        public int? IdRol { get; set; }
        public int? CveConsejero { get; set; }
    }
}
