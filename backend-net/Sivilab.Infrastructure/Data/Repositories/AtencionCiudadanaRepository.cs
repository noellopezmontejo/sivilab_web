using System.Collections.Generic;
using System.Data;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.DTOs.AtencionCiudadana;
using Sivilab.Core.Interfaces;

namespace Sivilab.Infrastructure.Data.Repositories
{
    public class AtencionCiudadanaRepository : IAtencionCiudadanaRepository
    {
        private readonly SivilabDbContext _context;

        public AtencionCiudadanaRepository(SivilabDbContext context)
        {
            _context = context;
        }

        public async Task<int> CrearAperturaAsync(MemorandumAperturaDto dto)
        {
            var idGenerado = new SqlParameter
            {
                ParameterName = "@IdMemorandumGenerado",
                SqlDbType = SqlDbType.Int,
                Direction = ParameterDirection.Output
            };

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Memorandum_CrearApertura @NumeroMemorandumApertura, @FechaApertura, @DescripcionBreve, @IdEmisorApertura, @EmisorAperturaPuesto, @EmisorAperturaArea, @NumeroPersonasSeguimiento, @IdMemorandumGenerado OUTPUT",
                new SqlParameter("@NumeroMemorandumApertura", dto.NumeroMemorandumApertura),
                new SqlParameter("@FechaApertura", dto.FechaApertura),
                new SqlParameter("@DescripcionBreve", dto.DescripcionBreve),
                new SqlParameter("@IdEmisorApertura", dto.IdEmisorApertura),
                new SqlParameter("@EmisorAperturaPuesto", dto.EmisorAperturaPuesto),
                new SqlParameter("@EmisorAperturaArea", dto.EmisorAperturaArea),
                new SqlParameter("@NumeroPersonasSeguimiento", dto.NumeroPersonasSeguimiento),
                idGenerado
            );

            return (int)idGenerado.Value;
        }

        public async Task VincularElementoAsync(int idMemorandum, int idPersona, string tipoElemento, string? historialSeguimiento)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Memorandum_VincularElemento @IdMemorandum, @IdPersona, @TipoElemento, @HistorialSeguimiento",
                new SqlParameter("@IdMemorandum", idMemorandum),
                new SqlParameter("@IdPersona", idPersona),
                new SqlParameter("@TipoElemento", tipoElemento),
                new SqlParameter("@HistorialSeguimiento", (object?)historialSeguimiento ?? DBNull.Value)
            );
        }

        public async Task CerrarMemorandumAsync(MemorandumCierreDto dto)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_Memorandum_Cerrar @IdMemorandum, @NumeroMemorandumCierre, @FechaEmisionCierre, @LugarEmision, @IdEmisorCierre, @EmisorCierrePuesto, @EmisorCierreArea, @IdDestinatario, @CuerpoDocumento",
                new SqlParameter("@IdMemorandum", dto.IdMemorandum),
                new SqlParameter("@NumeroMemorandumCierre", dto.NumeroMemorandumCierre),
                new SqlParameter("@FechaEmisionCierre", dto.FechaEmisionCierre),
                new SqlParameter("@LugarEmision", dto.LugarEmision),
                new SqlParameter("@IdEmisorCierre", dto.IdEmisorCierre),
                new SqlParameter("@EmisorCierrePuesto", dto.EmisorCierrePuesto),
                new SqlParameter("@EmisorCierreArea", dto.EmisorCierreArea),
                new SqlParameter("@IdDestinatario", dto.IdDestinatario),
                new SqlParameter("@CuerpoDocumento", dto.CuerpoDocumento)
            );
        }

        public async Task<bool> ReaperturarMemorandumAsync(int idMemorandum)
        {
            using var command = _context.Database.GetDbConnection().CreateCommand();
            command.CommandText = "sp_Memorandum_Reaperturar";
            command.CommandType = CommandType.StoredProcedure;
            command.Parameters.Add(new SqlParameter("@IdMemorandum", idMemorandum));

            if (command.Connection!.State != ConnectionState.Open)
            {
                await command.Connection.OpenAsync();
            }

            var result = await command.ExecuteScalarAsync();
            return result != null && result != DBNull.Value && System.Convert.ToInt32(result) > 0;
        }

        public async Task<IEnumerable<MemorandumListadoDto>> ObtenerListadoAsync(string? estado)
        {
            var results = new List<MemorandumListadoDto>();
            using var command = _context.Database.GetDbConnection().CreateCommand();
            command.CommandText = "sp_Memorandum_ObtenerListado";
            command.CommandType = CommandType.StoredProcedure;
            command.Parameters.Add(new SqlParameter("@Estado", (object?)estado ?? DBNull.Value));

            if (command.Connection!.State != ConnectionState.Open)
            {
                await command.Connection.OpenAsync();
            }

            using var reader = await command.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                results.Add(new MemorandumListadoDto
                {
                    IdMemorandum = reader.GetInt32(reader.GetOrdinal("IdMemorandum")),
                    NumeroMemorandumApertura = reader.GetString(reader.GetOrdinal("NumeroMemorandumApertura")),
                    NumeroMemorandumCierre = reader.IsDBNull(reader.GetOrdinal("NumeroMemorandumCierre")) ? null : reader.GetString(reader.GetOrdinal("NumeroMemorandumCierre")),
                    FechaApertura = reader.GetDateTime(reader.GetOrdinal("FechaApertura")),
                    DescripcionBreve = reader.GetString(reader.GetOrdinal("DescripcionBreve")),
                    EmisorApertura = reader.GetString(reader.GetOrdinal("EmisorApertura")),
                    NumeroPersonasSeguimiento = reader.GetInt32(reader.GetOrdinal("NumeroPersonasSeguimiento")),
                    Estado = reader.GetString(reader.GetOrdinal("Estado")),
                    FechaCreacion = reader.GetDateTime(reader.GetOrdinal("FechaCreacion"))
                });
            }

            return results;
        }

        public async Task<MemorandumDetalleDto?> ObtenerDetalleCompletoAsync(int idMemorandum)
        {
            MemorandumDetalleDto? result = null;
            using var command = _context.Database.GetDbConnection().CreateCommand();
            command.CommandText = "sp_Memorandum_ObtenerDetalleCompleto";
            command.CommandType = CommandType.StoredProcedure;
            command.Parameters.Add(new SqlParameter("@IdMemorandum", idMemorandum));

            if (command.Connection!.State != ConnectionState.Open)
            {
                await command.Connection.OpenAsync();
            }

            using var reader = await command.ExecuteReaderAsync();
            
            // 1. Info del Memorándum
            if (await reader.ReadAsync())
            {
                result = new MemorandumDetalleDto
                {
                    IdMemorandum = reader.GetInt32(reader.GetOrdinal("IdMemorandum")),
                    Estado = reader.GetString(reader.GetOrdinal("Estado")),
                    DescripcionBreve = reader.GetString(reader.GetOrdinal("DescripcionBreve")),
                    NumeroPersonasSeguimiento = reader.GetInt32(reader.GetOrdinal("NumeroPersonasSeguimiento")),
                    
                    NumeroMemorandumApertura = reader.GetString(reader.GetOrdinal("NumeroMemorandumApertura")),
                    FechaApertura = reader.GetDateTime(reader.GetOrdinal("FechaApertura")),
                    EmisorAperturaNombre = reader.GetString(reader.GetOrdinal("EmisorAperturaNombre")),
                    EmisorAperturaPuesto = reader.GetString(reader.GetOrdinal("EmisorAperturaPuesto")),
                    EmisorAperturaArea = reader.GetString(reader.GetOrdinal("EmisorAperturaArea")),

                    NumeroMemorandumCierre = reader.IsDBNull(reader.GetOrdinal("NumeroMemorandumCierre")) ? null : reader.GetString(reader.GetOrdinal("NumeroMemorandumCierre")),
                    FechaEmisionCierre = reader.IsDBNull(reader.GetOrdinal("FechaEmisionCierre")) ? null : reader.GetDateTime(reader.GetOrdinal("FechaEmisionCierre")),
                    LugarEmision = reader.IsDBNull(reader.GetOrdinal("LugarEmision")) ? null : reader.GetString(reader.GetOrdinal("LugarEmision")),
                    EmisorCierreNombre = reader.IsDBNull(reader.GetOrdinal("EmisorCierreNombre")) ? null : reader.GetString(reader.GetOrdinal("EmisorCierreNombre")),
                    EmisorCierrePuesto = reader.IsDBNull(reader.GetOrdinal("EmisorCierrePuesto")) ? null : reader.GetString(reader.GetOrdinal("EmisorCierrePuesto")),
                    EmisorCierreArea = reader.IsDBNull(reader.GetOrdinal("EmisorCierreArea")) ? null : reader.GetString(reader.GetOrdinal("EmisorCierreArea")),
                    
                    DestinatarioNombre = reader.IsDBNull(reader.GetOrdinal("DestinatarioNombre")) ? null : reader.GetString(reader.GetOrdinal("DestinatarioNombre")),
                    DestinatarioPuesto = reader.IsDBNull(reader.GetOrdinal("DestinatarioPuesto")) ? null : reader.GetString(reader.GetOrdinal("DestinatarioPuesto")),
                    CuerpoDocumento = reader.IsDBNull(reader.GetOrdinal("CuerpoDocumento")) ? null : reader.GetString(reader.GetOrdinal("CuerpoDocumento"))
                };
            }

            if (result != null && await reader.NextResultAsync())
            {
                // 2. Info de los Elementos
                while (await reader.ReadAsync())
                {
                    var elemento = new MemorandumElementoDto
                    {
                        IdMemorandumElemento = reader.GetInt32(reader.GetOrdinal("IdMemorandumElemento")),
                        IdPersona = reader.GetInt32(reader.GetOrdinal("IdPersona")),
                        TipoElemento = reader.GetString(reader.GetOrdinal("TipoElemento")),
                        HistorialSeguimiento = reader.IsDBNull(reader.GetOrdinal("HistorialSeguimiento")) ? null : reader.GetString(reader.GetOrdinal("HistorialSeguimiento")),
                        FechaVinculacion = reader.GetDateTime(reader.GetOrdinal("FechaVinculacion"))
                    };
                    
                    try
                    {
                        elemento.Municipio = reader.IsDBNull(reader.GetOrdinal("Municipio")) ? null : reader.GetString(reader.GetOrdinal("Municipio"));
                    }
                    catch (IndexOutOfRangeException)
                    {
                        // Fallback in case SP is not updated to return Municipio
                        elemento.Municipio = null;
                    }

                    result.Elementos.Add(elemento);
                }
            }
            
            await reader.CloseAsync();

            if (result != null && result.Elementos.Count > 0)
            {
                foreach (var el in result.Elementos)
                {
                    using var cmdName = _context.Database.GetDbConnection().CreateCommand();
                    if (el.TipoElemento == "prospecto")
                    {
                        cmdName.CommandText = "SELECT TOP 1 ISNULL(Nombre, '') + ' ' + ISNULL(Apellidos, '') FROM CallCenter_Prospectos WHERE IdProspecto = @id";
                    }
                    else if (el.TipoElemento == "candidato")
                    {
                        cmdName.CommandText = "SELECT TOP 1 ISNULL(Nombre, '') + ' ' + ISNULL(Paterno, '') + ' ' + ISNULL(Materno, '') FROM Solicitante WHERE Id_Sol = @id OR CveSolicitante = @id";
                    }
                    else
                    {
                        continue;
                    }
                    
                    cmdName.Parameters.Add(new SqlParameter("@id", el.IdPersona));
                    var nameObj = await cmdName.ExecuteScalarAsync();
                    if (nameObj != null && nameObj != DBNull.Value)
                    {
                        el.NombrePersona = nameObj.ToString()?.Trim();
                    }
                }
            }

            return result;
        }
    }
}
