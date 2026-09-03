using System;

namespace Sivilab.Core.Entities
{
    public class AccesoWeb
    {
        public int CveAccesoWeb { get; set; }
        public string? Curp { get; set; }
        public string? Nombre { get; set; }
        public string? Paterrno { get; set; } // Note the legacy typo with double 'r'
        public string? Materno { get; set; }
        public string? UserName { get; set; }
        public string? Email { get; set; }
        public string? PasswordHash { get; set; }
        public bool? IsEmailConfirmed { get; set; }
        public string? ConfirmationCode { get; set; }
        public string? Role { get; set; }
        public bool? Activo { get; set; }
    }
}
