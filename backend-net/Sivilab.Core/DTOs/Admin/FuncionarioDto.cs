using System.ComponentModel.DataAnnotations;

namespace Sivilab.Core.DTOs.Admin
{
    public class FuncionarioDto
    {
        public int IdFuncionario { get; set; }

        [Required(ErrorMessage = "El nombre es obligatorio")]
        public string NombreCompleto { get; set; } = string.Empty;

        public string? Puesto { get; set; }
        
        public string? Area { get; set; }
        
        public bool Activo { get; set; }
    }
}
