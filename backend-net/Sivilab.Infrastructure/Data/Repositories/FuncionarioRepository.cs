using System.Collections.Generic;
using System.Data;
using System.Threading.Tasks;
using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Sivilab.Core.DTOs.Admin;
using Sivilab.Core.Interfaces;

namespace Sivilab.Infrastructure.Data.Repositories
{
    public class FuncionarioRepository : IFuncionarioRepository
    {
        private readonly string _connectionString;

        public FuncionarioRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") 
                                ?? throw new System.ArgumentNullException(nameof(configuration));
        }

        public async Task<IEnumerable<FuncionarioDto>> ObtenerListadoAsync(bool incluirInactivos = true)
        {
            using var connection = new SqlConnection(_connectionString);
            var parameters = new DynamicParameters();
            parameters.Add("@IncluirInactivos", incluirInactivos);

            return await connection.QueryAsync<FuncionarioDto>(
                "sp_Funcionarios_Listar", 
                parameters, 
                commandType: CommandType.StoredProcedure
            );
        }

        public async Task<int> CrearAsync(FuncionarioDto funcionario)
        {
            using var connection = new SqlConnection(_connectionString);
            var parameters = new DynamicParameters();
            parameters.Add("@NombreCompleto", funcionario.NombreCompleto);
            parameters.Add("@Puesto", funcionario.Puesto);
            parameters.Add("@Area", funcionario.Area);
            parameters.Add("@Activo", funcionario.Activo);

            return await connection.ExecuteScalarAsync<int>(
                "sp_Funcionarios_Crear", 
                parameters, 
                commandType: CommandType.StoredProcedure
            );
        }

        public async Task ActualizarAsync(FuncionarioDto funcionario)
        {
            using var connection = new SqlConnection(_connectionString);
            var parameters = new DynamicParameters();
            parameters.Add("@IdFuncionario", funcionario.IdFuncionario);
            parameters.Add("@NombreCompleto", funcionario.NombreCompleto);
            parameters.Add("@Puesto", funcionario.Puesto);
            parameters.Add("@Area", funcionario.Area);
            parameters.Add("@Activo", funcionario.Activo);

            await connection.ExecuteAsync(
                "sp_Funcionarios_Actualizar", 
                parameters, 
                commandType: CommandType.StoredProcedure
            );
        }

        public async Task AlternarEstadoAsync(int idFuncionario)
        {
            using var connection = new SqlConnection(_connectionString);
            var parameters = new DynamicParameters();
            parameters.Add("@IdFuncionario", idFuncionario);

            await connection.ExecuteAsync(
                "sp_Funcionarios_AlternarEstado", 
                parameters, 
                commandType: CommandType.StoredProcedure
            );
        }
    }
}
