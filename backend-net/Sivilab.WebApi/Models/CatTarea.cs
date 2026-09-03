namespace Sivilab.WebApi.Models
{
    public class CatTarea
    {
        public int IdTarea { get; set; }
        public string Nombre { get; set; } = null!;
        public string ClaveUnica { get; set; } = null!;
        public string? Descripcion { get; set; }
    }

    public class RolTarea
    {
        public int IdRol { get; set; }
        public int IdTarea { get; set; }
    }
}
