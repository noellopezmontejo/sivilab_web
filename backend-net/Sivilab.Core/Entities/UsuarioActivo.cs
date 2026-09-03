namespace Sivilab.Core.Entities
{
    public class UsuarioActivo
    {
        public int Id { get; set; }
        public string Username { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string PasswordHash { get; set; } = null!;
        public string UserType { get; set; } = null!;
        public bool Activo { get; set; }
        public int? AsociadoId { get; set; }
    }
}
