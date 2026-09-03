namespace Sivilab.Core.Entities
{
    public class UsuarioRole
    {
        public int Id { get; set; }
        public int UsuarioId { get; set; }
        public string UserType { get; set; } = null!;
        public int RoleId { get; set; }
        
        public Role Role { get; set; } = null!;
    }
}
