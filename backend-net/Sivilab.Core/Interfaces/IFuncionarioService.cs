using System.Collections.Generic;
using System.Threading.Tasks;
using Sivilab.Core.DTOs.Admin;

namespace Sivilab.Core.Interfaces
{
    public interface IFuncionarioService
    {
        Task<IEnumerable<FuncionarioDto>> ObtenerListadoAsync(bool incluirInactivos = true);
        Task<int> CrearAsync(FuncionarioDto funcionario);
        Task ActualizarAsync(FuncionarioDto funcionario);
        Task AlternarEstadoAsync(int idFuncionario);
    }
}
