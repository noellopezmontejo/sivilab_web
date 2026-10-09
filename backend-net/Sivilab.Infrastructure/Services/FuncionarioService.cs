using System.Collections.Generic;
using System.Threading.Tasks;
using Sivilab.Core.DTOs.Admin;
using Sivilab.Core.Interfaces;

namespace Sivilab.Infrastructure.Services
{
    public class FuncionarioService : IFuncionarioService
    {
        private readonly IFuncionarioRepository _repository;

        public FuncionarioService(IFuncionarioRepository repository)
        {
            _repository = repository;
        }

        public async Task<IEnumerable<FuncionarioDto>> ObtenerListadoAsync(bool incluirInactivos = true)
        {
            return await _repository.ObtenerListadoAsync(incluirInactivos);
        }

        public async Task<int> CrearAsync(FuncionarioDto funcionario)
        {
            return await _repository.CrearAsync(funcionario);
        }

        public async Task ActualizarAsync(FuncionarioDto funcionario)
        {
            await _repository.ActualizarAsync(funcionario);
        }

        public async Task AlternarEstadoAsync(int idFuncionario)
        {
            await _repository.AlternarEstadoAsync(idFuncionario);
        }
    }
}
