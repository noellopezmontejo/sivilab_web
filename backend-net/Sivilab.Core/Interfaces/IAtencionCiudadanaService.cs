using System.Collections.Generic;
using System.Threading.Tasks;
using Sivilab.Core.DTOs.AtencionCiudadana;

namespace Sivilab.Core.Interfaces
{
    public interface IAtencionCiudadanaService
    {
        Task<int> CrearAperturaAsync(MemorandumAperturaDto dto);
        Task VincularElementoAsync(int idMemorandum, int idPersona, string tipoElemento, string? historialSeguimiento);
        Task CerrarMemorandumAsync(MemorandumCierreDto dto);
        Task<bool> ReaperturarMemorandumAsync(int idMemorandum);
        Task<IEnumerable<MemorandumListadoDto>> ObtenerListadoAsync(string? estado);
        Task<MemorandumDetalleDto?> ObtenerDetalleCompletoAsync(int idMemorandum);
        Task<byte[]> GenerarPdfExpedienteAsync(int idMemorandum);
    }
}
