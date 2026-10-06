using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Dapper;
using System.Threading.Tasks;
using System.Security.Claims;
using System;
using System.Collections.Generic;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class CallCenterController : ControllerBase
    {
        private readonly string _connectionString;

        public CallCenterController(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
        }

        public class RegistrarLlamadaRequest
        {
            public string TipoAtencion { get; set; } = string.Empty;
            public int? SolicitanteId { get; set; }
            public int? CitaId { get; set; }
            public int? VacanteId { get; set; }
            public int? DuracionMinutos { get; set; }
            public string? Observaciones { get; set; }
        }

        [HttpPost("registrar-llamada")]
        public async Task<IActionResult> RegistrarLlamada([FromBody] RegistrarLlamadaRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId))
            {
                return Unauthorized(new { error = "Usuario no vÃ¡lido." });
            }

            if (string.IsNullOrWhiteSpace(request.TipoAtencion))
            {
                return BadRequest(new { error = "El tipo de atenciÃ³n es requerido." });
            }

            using (var connection = new SqlConnection(_connectionString))
            {
                var parameters = new DynamicParameters();
                parameters.Add("@UsuarioId", userId);
                parameters.Add("@TipoAtencion", request.TipoAtencion);
                parameters.Add("@SolicitanteId", request.SolicitanteId);
                parameters.Add("@CitaId", request.CitaId);
                parameters.Add("@VacanteId", request.VacanteId);
                parameters.Add("@DuracionMinutos", request.DuracionMinutos);
                parameters.Add("@Observaciones", request.Observaciones);

                var llamadaId = await connection.ExecuteScalarAsync<int>("SP_RegistrarLlamada", parameters, commandType: System.Data.CommandType.StoredProcedure);

                return Ok(new { message = "Llamada registrada correctamente", llamadaId });
            }
        }

        [HttpGet("estadisticas")]
        public async Task<IActionResult> GetEstadisticas([FromQuery] string? fechaInicio, [FromQuery] string? fechaFin)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId))
            {
                return Unauthorized(new { error = "Usuario no vÃ¡lido." });
            }

            using (var connection = new SqlConnection(_connectionString))
            {
                var parameters = new DynamicParameters();
                parameters.Add("@UsuarioId", userId);
                
                if (DateTime.TryParse(fechaInicio, out DateTime fInicio))
                {
                    parameters.Add("@FechaInicio", fInicio);
                }
                if (DateTime.TryParse(fechaFin, out DateTime fFin))
                {
                    parameters.Add("@FechaFin", fFin);
                }

                var stats = await connection.QueryFirstOrDefaultAsync("SP_GetConteoLlamadas", parameters, commandType: System.Data.CommandType.StoredProcedure);

                if (stats == null)
                {
                    return Ok(new
                    {
                        totalLlamadas = 0,
                        llamadasCitas = 0,
                        llamadasSeguimiento = 0,
                        llamadasPostulacion = 0,
                        llamadasPerfil = 0
                    });
                }

                return Ok(new
                {
                    totalLlamadas = stats.TotalLlamadas,
                    llamadasCitas = stats.LlamadasCitas,
                    llamadasSeguimiento = stats.LlamadasSeguimiento,
                    llamadasPostulacion = stats.LlamadasPostulacion,
                    llamadasPerfil = stats.LlamadasPerfil
                });
            }
        }

        [HttpGet("citas-list")]
        public async Task<IActionResult> GetCitasList([FromQuery] int? consejeroCapturaId, [FromQuery] int? consejeroCanalizadoId, [FromQuery] string? fechaInicio, [FromQuery] string? fechaFin)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId))
            {
                return Unauthorized(new { error = "Usuario no vÃ¡lido." });
            }

            using (var connection = new SqlConnection(_connectionString))
            {
                var parameters = new DynamicParameters();
                parameters.Add("@ConsejeroCapturaId", consejeroCapturaId);
                parameters.Add("@ConsejeroCanalizadoId", consejeroCanalizadoId);
                
                if (DateTime.TryParse(fechaInicio, out DateTime fInicio))
                {
                    parameters.Add("@FechaInicio", fInicio);
                }
                if (DateTime.TryParse(fechaFin, out DateTime fFin))
                {
                    parameters.Add("@FechaFin", fFin);
                }

                var citasList = await connection.QueryAsync("SP_GetCallCenterCitasList", parameters, commandType: System.Data.CommandType.StoredProcedure);

                return Ok(citasList);
            }
        }

        // ==========================================
        // ENDPOINTS PARA MEMORANDUMS
        // ==========================================

        public class CreateMemorandumRequest
        {
            public string Folio { get; set; } = string.Empty;
            public DateTime FechaRecepcion { get; set; }
            public string Remitente { get; set; } = string.Empty;
            public string Asunto { get; set; } = string.Empty;
        }

        [HttpGet("memorandums")]
        public async Task<IActionResult> GetMemorandums()
        {
            using (var connection = new SqlConnection(_connectionString))
            {
                var memos = await connection.QueryAsync("sp_GetMemorandums", commandType: System.Data.CommandType.StoredProcedure);
                return Ok(memos);
            }
        }

        [HttpPost("memorandums")]
        public async Task<IActionResult> CreateMemorandum([FromBody] CreateMemorandumRequest req)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            using (var connection = new SqlConnection(_connectionString))
            {
                var parameters = new DynamicParameters();
                parameters.Add("@Folio", req.Folio);
                parameters.Add("@FechaRecepcion", req.FechaRecepcion);
                parameters.Add("@Remitente", req.Remitente);
                parameters.Add("@Asunto", req.Asunto);
                parameters.Add("@CreatedBy", userId);
                parameters.Add("@NewId", dbType: System.Data.DbType.Int32, direction: System.Data.ParameterDirection.Output);

                await connection.ExecuteAsync("sp_InsertMemorandum", parameters, commandType: System.Data.CommandType.StoredProcedure);
                
                int newId = parameters.Get<int>("@NewId");
                return Ok(new { id = newId });
            }
        }

        [HttpPut("memorandums/{id}/estatus")]
        public async Task<IActionResult> UpdateMemorandumStatus(int id, [FromBody] int estatus)
        {
            using (var connection = new SqlConnection(_connectionString))
            {
                var parameters = new DynamicParameters();
                parameters.Add("@Id", id);
                parameters.Add("@Estatus", estatus);
                await connection.ExecuteAsync("sp_UpdateMemorandumStatus", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok();
            }
        }

        // ==========================================
        // ENDPOINTS PARA ATENCION CIUDADANA
        // ==========================================

        public class SaveAtencionCiudadanaRequest
        {
            public int? Id { get; set; }
            public int MemorandumId { get; set; }
            public string Nombre { get; set; } = string.Empty;
            public string Telefono { get; set; } = string.Empty;
            public bool Contesto { get; set; }
            public bool Interesado { get; set; }
            public bool CitaAgendada { get; set; }
            public int? CveAtencionCita { get; set; }
            public int? CveSolicitante { get; set; }
            public string? Observaciones { get; set; }
        }

        [HttpGet("memorandums/{id}/atenciones")]
        public async Task<IActionResult> GetAtencionesByMemo(int id)
        {
            using (var connection = new SqlConnection(_connectionString))
            {
                var parameters = new DynamicParameters();
                parameters.Add("@MemorandumId", id);
                var atenciones = await connection.QueryAsync("sp_GetAtencionCiudadanaByMemo", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(atenciones);
            }
        }

        [HttpPost("memorandums/atenciones")]
        public async Task<IActionResult> SaveAtencionCiudadana([FromBody] SaveAtencionCiudadanaRequest req)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            using (var connection = new SqlConnection(_connectionString))
            {
                if (req.Id.HasValue && req.Id.Value > 0)
                {
                    var updateParams = new DynamicParameters();
                    updateParams.Add("@Id", req.Id.Value);
                    updateParams.Add("@Nombre", req.Nombre);
                    updateParams.Add("@Telefono", req.Telefono);
                    updateParams.Add("@Contesto", req.Contesto);
                    updateParams.Add("@Interesado", req.Interesado);
                    updateParams.Add("@CitaAgendada", req.CitaAgendada);
                    updateParams.Add("@CveSolicitante", req.CveSolicitante);
                    updateParams.Add("@Observaciones", req.Observaciones);
                    
                    await connection.ExecuteAsync("sp_UpdateAtencionCiudadana", updateParams, commandType: System.Data.CommandType.StoredProcedure);
                    return Ok(new { id = req.Id.Value });
                }
                else
                {
                    var insertParams = new DynamicParameters();
                    insertParams.Add("@MemorandumId", req.MemorandumId);
                    insertParams.Add("@Nombre", req.Nombre);
                    insertParams.Add("@Telefono", req.Telefono);
                    insertParams.Add("@Contesto", req.Contesto);
                    insertParams.Add("@Interesado", req.Interesado);
                    insertParams.Add("@CitaAgendada", req.CitaAgendada);
                    insertParams.Add("@CveSolicitante", req.CveSolicitante);
                    insertParams.Add("@Observaciones", req.Observaciones);
                    insertParams.Add("@CreatedBy", userId);
                    insertParams.Add("@NewId", dbType: System.Data.DbType.Int32, direction: System.Data.ParameterDirection.Output);
                    
                    await connection.ExecuteAsync("sp_InsertAtencionCiudadana", insertParams, commandType: System.Data.CommandType.StoredProcedure);
                    int newId = insertParams.Get<int>("@NewId");
                    return Ok(new { id = newId });
                }
            }
        }

        // ==========================================
        // EXPORTACION A PDF (QUESTPDF)
        // ==========================================
        [HttpGet("memorandums/{id}/pdf")]
        public async Task<IActionResult> DownloadMemorandumPdf(int id)
        {
            IEnumerable<dynamic> atenciones;
            dynamic memo;

            using (var connection = new SqlConnection(_connectionString))
            {
                // Fetch memo
                var memos = await connection.QueryAsync("sp_GetMemorandums", commandType: System.Data.CommandType.StoredProcedure);
                memo = ((List<dynamic>)memos).Find(m => m.Id == id);

                if (memo == null) return NotFound("Memorandum no encontrado");

                var paramAtenciones = new DynamicParameters();
                paramAtenciones.Add("@MemorandumId", id);
                atenciones = await connection.QueryAsync("sp_GetAtencionCiudadanaByMemo", paramAtenciones, commandType: System.Data.CommandType.StoredProcedure);
            }

            QuestPDF.Settings.License = LicenseType.Community;

            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(2, Unit.Centimetre);
                    page.PageColor(Colors.White);
                    page.DefaultTextStyle(x => x.FontSize(10).FontFamily("Arial"));

                    page.Header().Element(c => ComposeHeader(c, memo));
                    page.Content().Element(c => ComposeContent(c, atenciones));
                    page.Footer().Element(ComposeFooter);
                });
            });

            var pdfStream = new System.IO.MemoryStream();
            document.GeneratePdf(pdfStream);
            pdfStream.Position = 0;

            return File(pdfStream, "application/pdf", $"Respuesta_Memorandum_{memo.Folio}.pdf");
        }

        private void ComposeHeader(IContainer container, dynamic memo)
        {
            container.Column(col =>
            {
                col.Item().Text("GOBIERNO DEL ESTADO").FontSize(16).Bold().AlignCenter();
                col.Item().Text("COORDINACIÓN DE ATENCIÓN CIUDADANA").FontSize(14).Bold().AlignCenter();
                col.Spacing(10);
                
                col.Item().Text($"Respuesta al Memorándum: {memo.Folio}").FontSize(12).Bold();
                col.Item().Text($"Fecha de Recepción: {memo.FechaRecepcion:dd/MM/yyyy}");
                col.Item().Text($"Remitente: {memo.Remitente}");
                col.Item().Text($"Asunto: {memo.Asunto}");
                col.Spacing(15);
            });
        }

        private void ComposeContent(IContainer container, IEnumerable<dynamic> atenciones)
        {
            container.Column(col =>
            {
                col.Spacing(10);
                col.Item().Text("Resultados de Llamadas Realizadas").FontSize(12).Bold().Underline();
                
                col.Item().Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        columns.RelativeColumn(3);
                        columns.RelativeColumn(2);
                        columns.RelativeColumn(2);
                        columns.RelativeColumn(3);
                    });

                    table.Header(header =>
                    {
                        header.Cell().BorderBottom(1).PaddingBottom(5).Text("Nombre").Bold();
                        header.Cell().BorderBottom(1).PaddingBottom(5).Text("Teléfono").Bold();
                        header.Cell().BorderBottom(1).PaddingBottom(5).Text("Estatus").Bold();
                        header.Cell().BorderBottom(1).PaddingBottom(5).Text("Observaciones").Bold();
                    });

                    foreach (var atencion in atenciones)
                    {
                        string estatus = "No contestó";
                        if (atencion.Contesto)
                        {
                            if (atencion.CitaAgendada) estatus = "Cita Agendada";
                            else if (atencion.Interesado) estatus = "Interesado, sin cita";
                            else estatus = "No Interesado";
                        }

                        table.Cell().PaddingBottom(3).Text((string)atencion.Nombre);
                        table.Cell().PaddingBottom(3).Text((string)atencion.Telefono);
                        table.Cell().PaddingBottom(3).Text(estatus);
                        table.Cell().PaddingBottom(3).Text((string)(atencion.Observaciones ?? ""));
                    }
                });
            });
        }

        private void ComposeFooter(IContainer container)
        {
            container.AlignCenter().Text(x =>
            {
                x.Span("Página ");
                x.CurrentPageNumber();
                x.Span(" de ");
                x.TotalPages();
            });
        }

        // --- INICIO MÓDULO PROSPECTOS (ATENCIÓN CIUDADANA) ---

        public class ProspectoDto
        {
            public string Nombre { get; set; } = string.Empty;
            public string? Apellidos { get; set; }
            public string? Telefono { get; set; }
            public string? Correo { get; set; }
            public int? IdOrigenProspecto { get; set; }
            public int? IdConsejeroAsignado { get; set; }
            public string? NotasOrigen { get; set; }
        }

        public class InteraccionProspectoDto
        {
            public int IdResultadoInteraccion { get; set; }
            public string? Observaciones { get; set; }
        }

        public class ConvertirProspectoDto
        {
            public int IdBuscadorConvertido { get; set; }
        }

        [HttpPost("prospectos")]
        public async Task<IActionResult> InsertarProspecto([FromBody] ProspectoDto request)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@Nombre", request.Nombre);
                parameters.Add("@Apellidos", request.Apellidos);
                parameters.Add("@Telefono", request.Telefono);
                parameters.Add("@Correo", request.Correo);
                parameters.Add("@IdOrigenProspecto", request.IdOrigenProspecto);
                parameters.Add("@IdConsejeroAsignado", request.IdConsejeroAsignado);
                parameters.Add("@NotasOrigen", request.NotasOrigen);

                var idProspecto = await connection.ExecuteScalarAsync<int>("sp_InsertarProspecto", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true, idProspecto });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al insertar prospecto", error = ex.Message });
            }
        }

        [HttpGet("prospectos")]
        public async Task<IActionResult> ObtenerProspectos([FromQuery] int? idConsejeroAsignado, [FromQuery] bool soloActivos = true)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdConsejeroAsignado", idConsejeroAsignado);
                parameters.Add("@SoloActivos", soloActivos ? 1 : 0);

                var prospectos = await connection.QueryAsync("sp_ObtenerProspectos", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true, prospectos });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al obtener prospectos", error = ex.Message });
            }
        }

        [HttpGet("prospectos/{id}/interacciones")]
        public async Task<IActionResult> ObtenerInteracciones(int id)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdProspecto", id);
                var interacciones = await connection.QueryAsync("sp_ObtenerInteraccionesProspecto", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true, interacciones });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al obtener interacciones", error = ex.Message });
            }
        }

        [HttpPost("prospectos/{id}/interacciones")]
        public async Task<IActionResult> RegistrarInteraccion(int id, [FromBody] InteraccionProspectoDto request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized(new { error = "Usuario no válido." });

            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdProspecto", id);
                parameters.Add("@IdConsejero", userId);
                parameters.Add("@IdResultadoInteraccion", request.IdResultadoInteraccion);
                parameters.Add("@Observaciones", request.Observaciones);

                var nuevoEstatus = await connection.ExecuteScalarAsync<int>("sp_RegistrarInteraccionProspecto", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true, nuevoEstatusId = nuevoEstatus });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al registrar interacción", error = ex.Message });
            }
        }

        [HttpPost("prospectos/{id}/convertir")]
        public async Task<IActionResult> ConvertirABuscador(int id, [FromBody] ConvertirProspectoDto request)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@IdProspecto", id);
                parameters.Add("@IdBuscadorConvertido", request.IdBuscadorConvertido);

                await connection.ExecuteAsync("sp_ConvertirProspectoABuscador", parameters, commandType: System.Data.CommandType.StoredProcedure);
                return Ok(new { success = true });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al convertir prospecto", error = ex.Message });
            }
        }
        // --- FIN MÓDULO PROSPECTOS ---
}
}
