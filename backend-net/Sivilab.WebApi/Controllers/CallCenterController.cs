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
using System.Linq;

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
                return Unauthorized(new { error = "Usuario no vÃƒÂ¡lido." });
            }

            if (string.IsNullOrWhiteSpace(request.TipoAtencion))
            {
                return BadRequest(new { error = "El tipo de atenciÃƒÂ³n es requerido." });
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

        public class RegistrarLlamadaExpedienteRequest
        {
            public int SolicitanteId { get; set; }
            public int IdResultadoInteraccion { get; set; } = 1;
            public int CveOrigenAtencion { get; set; } = 4; // 4 = LLAMADA SALIENTE, 3 = LLAMADA ENTRANTE
            public int? DuracionMinutos { get; set; } = 1;
            public string Observaciones { get; set; } = string.Empty;
        }

        [HttpPost("registrar-llamada-expediente")]
        public async Task<IActionResult> RegistrarLlamadaExpediente([FromBody] RegistrarLlamadaExpedienteRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId))
            {
                return Unauthorized(new { error = "Usuario no válido." });
            }

            if (request.SolicitanteId <= 0)
            {
                return BadRequest(new { error = "El identificador del candidato es requerido." });
            }

            if (string.IsNullOrWhiteSpace(request.Observaciones))
            {
                return BadRequest(new { error = "Las observaciones de la llamada son requeridas." });
            }

            using (var connection = new SqlConnection(_connectionString))
            {
                await connection.OpenAsync();

                string resultadoDesc = request.IdResultadoInteraccion switch
                {
                    1 => "No Contestó",
                    2 => "Buzón de Voz",
                    3 => "Número Equivocado / Fuera de Servicio",
                    4 => "Contactado (Pide volver a llamar)",
                    5 => "Contactado (No interesado)",
                    6 => "Contactado (Cita no concretada)",
                    _ => "Contacto Telefónico"
                };

                int cveEstatusCita = request.IdResultadoInteraccion switch
                {
                    1 => 6, // No contesto la llamada
                    2 => 6, // No contesto la llamada
                    3 => 3, // Cancelada
                    _ => 2  // Atendida
                };

                var unOp = await connection.ExecuteScalarAsync<int?>("SELECT CveUnOperativa FROM dbo.Users WHERE CveUser = @UsuarioId", new { UsuarioId = userId });
                int cveUnOperativa = unOp ?? 1;

                string textoObs = $"[LLAMADA CALL CENTER - {resultadoDesc}]: {request.Observaciones.Trim()}";

                var spParams = new DynamicParameters();
                spParams.Add("@CveSolicitante", request.SolicitanteId);
                spParams.Add("@CveHorario", 1);
                spParams.Add("@Fecha", DateTime.Today);
                spParams.Add("@CveOrigenAtencion", request.CveOrigenAtencion > 0 ? request.CveOrigenAtencion : 4); // 4 = LLAMADA SALIENTE
                spParams.Add("@CveEstatusCita", cveEstatusCita);
                spParams.Add("@CveUnOperativa", cveUnOperativa);
                spParams.Add("@CveUser", userId);
                spParams.Add("@CveTipoCita", 10); // 10 = CALL CENTER
                spParams.Add("@ChkEvento", 0);
                spParams.Add("@CveEvento", (object?)null);
                spParams.Add("@Observaciones", textoObs);
                spParams.Add("@CveUserCanalizo", (object?)null);
                spParams.Add("@CveAtencion", dbType: System.Data.DbType.Int32, direction: System.Data.ParameterDirection.Output);

                await connection.ExecuteAsync("sp_CrearCita", spParams, commandType: System.Data.CommandType.StoredProcedure, commandTimeout: 60);
                int cveAtencion = spParams.Get<int>("@CveAtencion");

                var callParams = new DynamicParameters();
                callParams.Add("@UsuarioId", userId);
                callParams.Add("@TipoAtencion", "Gestión Expediente - Sin Cita");
                callParams.Add("@SolicitanteId", request.SolicitanteId);
                callParams.Add("@CitaId", cveAtencion);
                callParams.Add("@VacanteId", (object?)null);
                callParams.Add("@DuracionMinutos", request.DuracionMinutos ?? 1);
                callParams.Add("@Observaciones", textoObs);

                await connection.ExecuteAsync("SP_RegistrarLlamada", callParams, commandType: System.Data.CommandType.StoredProcedure, commandTimeout: 60);

                // Si el buscador está vinculado a un prospecto en CallCenter_Prospectos, registrar también interacción
                var idProspecto = await connection.ExecuteScalarAsync<int?>(
                    "SELECT TOP 1 IdProspecto FROM dbo.CallCenter_Prospectos WHERE IdBuscadorConvertido = @SeekerId", 
                    new { SeekerId = request.SolicitanteId }
                );

                if (idProspecto.HasValue && idProspecto.Value > 0)
                {
                    var interaccionParams = new DynamicParameters();
                    interaccionParams.Add("@IdProspecto", idProspecto.Value);
                    interaccionParams.Add("@IdConsejero", userId);
                    interaccionParams.Add("@IdResultadoInteraccion", request.IdResultadoInteraccion);
                    interaccionParams.Add("@Observaciones", textoObs);

                    try
                    {
                        await connection.ExecuteAsync("SP_RegistrarInteraccionProspecto", interaccionParams, commandType: System.Data.CommandType.StoredProcedure);
                    }
                    catch
                    {
                        await connection.ExecuteAsync(
                            "INSERT INTO dbo.CallCenter_Interacciones (IdProspecto, IdConsejero, IdResultadoInteraccion, Observaciones, FechaHora) VALUES (@IdProspecto, @IdConsejero, @IdResultadoInteraccion, @Observaciones, GETDATE())",
                            interaccionParams
                        );
                    }
                }

                return Ok(new 
                { 
                    success = true, 
                    message = "Llamada registrada correctamente como atención libre en el expediente",
                    cveAtencion,
                    resultadoDesc,
                    cveEstatusCita
                });
            }
        }


        [HttpGet("estadisticas")]
        public async Task<IActionResult> GetEstadisticas([FromQuery] string? fechaInicio, [FromQuery] string? fechaFin)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId))
            {
                return Unauthorized(new { error = "Usuario no vÃƒÂ¡lido." });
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
                return Unauthorized(new { error = "Usuario no vÃƒÂ¡lido." });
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
                col.Item().Text("COORDINACIÃ“N DE ATENCIÃ“N CIUDADANA").FontSize(14).Bold().AlignCenter();
                col.Spacing(10);
                
                col.Item().Text($"Respuesta al MemorÃ¡ndum: {memo.Folio}").FontSize(12).Bold();
                col.Item().Text($"Fecha de RecepciÃ³n: {memo.FechaRecepcion:dd/MM/yyyy}");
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
                        header.Cell().BorderBottom(1).PaddingBottom(5).Text("TelÃ©fono").Bold();
                        header.Cell().BorderBottom(1).PaddingBottom(5).Text("Estatus").Bold();
                        header.Cell().BorderBottom(1).PaddingBottom(5).Text("Observaciones").Bold();
                    });

                    foreach (var atencion in atenciones)
                    {
                        string estatus = "No contestÃ³";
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
                x.Span("PÃ¡gina ");
                x.CurrentPageNumber();
                x.Span(" de ");
                x.TotalPages();
            });
        }

        // --- INICIO MÃ“DULO PROSPECTOS (ATENCIÃ“N CIUDADANA) ---

        public class ProspectoDto
        {
            public string Nombre { get; set; } = string.Empty;
            public string? Apellidos { get; set; }
            public string? Telefono { get; set; }
            public string? Correo { get; set; }
            public int? IdOrigenProspecto { get; set; }
            public int? IdConsejeroAsignado { get; set; }
            public string? NotasOrigen { get; set; }
            public string? CP { get; set; }
            public string? Estado { get; set; }
            public string? Municipio { get; set; }
            public string? Colonia { get; set; }
            public string? Pais { get; set; }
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
                parameters.Add("@CP", request.CP);
                parameters.Add("@Estado", request.Estado);
                parameters.Add("@Municipio", request.Municipio);
                parameters.Add("@Colonia", request.Colonia);
                parameters.Add("@Pais", request.Pais);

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

        [HttpGet("prospectos/{id}/interacciones/pdf")]
        public async Task<IActionResult> ObtenerInteraccionesPdf(int id)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                
                // Get prospecto info
                var pParams = new DynamicParameters();
                pParams.Add("@IdConsejeroAsignado", null);
                pParams.Add("@SoloActivos", 0);
                var prospectos = await connection.QueryAsync("sp_ObtenerProspectos", pParams, commandType: System.Data.CommandType.StoredProcedure);
                var prospecto = prospectos.FirstOrDefault(p => p.IdProspecto == id);
                var nombreCompleto = prospecto != null ? $"{prospecto.Nombre} {prospecto.Apellidos}".Trim() : $"Prospecto {id}";

                // Get interacciones
                var parameters = new DynamicParameters();
                parameters.Add("@IdProspecto", id);
                var interacciones = (await connection.QueryAsync("sp_ObtenerInteraccionesProspecto", parameters, commandType: System.Data.CommandType.StoredProcedure)).ToList();

                var logoIzqPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "logo_izq.png");
                var logoDerPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "logo_der.png");
                var plecaPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "pleca.png");

                QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;
                QuestPDF.Settings.UseSystemFonts = true;

                var document = QuestPDF.Fluent.Document.Create(container =>
                {
                    container.Page(page =>
                    {
                        page.Size(QuestPDF.Helpers.PageSizes.Letter);
                        page.MarginTop(1.5f, QuestPDF.Infrastructure.Unit.Centimetre);
                        page.MarginBottom(1f, QuestPDF.Infrastructure.Unit.Centimetre);
                        page.MarginLeft(2f, QuestPDF.Infrastructure.Unit.Centimetre);
                        page.MarginRight(2f, QuestPDF.Infrastructure.Unit.Centimetre);
                        page.PageColor(QuestPDF.Helpers.Colors.White);
                        page.DefaultTextStyle(x => x.FontSize(10).FontColor(QuestPDF.Helpers.Colors.Black));

                        page.Header().Column(col =>
                        {
                            col.Item().Row(row =>
                            {
                                if (System.IO.File.Exists(logoIzqPath)) row.ConstantItem(120).Image(logoIzqPath);
                                else row.ConstantItem(120);

                                row.RelativeItem().AlignCenter().Column(c => { c.Item().Text("SECRETARÍA DE ECONOMÍA Y DEL TRABAJO").FontSize(12).Bold().FontColor("#611232"); c.Item().Text("SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO").FontSize(10).FontColor(QuestPDF.Helpers.Colors.Grey.Darken2); c.Item().Text("DIRECCIÓN DE VINCULACIÓN LABORAL").FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Medium); });

                                if (System.IO.File.Exists(logoDerPath)) row.ConstantItem(120).AlignRight().Image(logoDerPath);
                                else row.ConstantItem(120);
                            });

                            col.Item().PaddingTop(20).AlignCenter().Column(c =>
                            {
                                c.Item().AlignCenter().Text("Historial de Interacciones (Prospecto)").FontSize(16).Bold().FontColor(QuestPDF.Helpers.Colors.Black);
                                c.Item().AlignCenter().Text(nombreCompleto.ToUpper()).FontSize(11).FontColor(QuestPDF.Helpers.Colors.Grey.Darken2);
                                c.Item().AlignCenter().Text($"Fecha de emisión: {DateTime.Now:d 'de' MMMM 'de' yyyy} | ID Sistema: {id}").FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                            });
                            col.Item().PaddingTop(15).LineHorizontal(4).LineColor("#611232");
                        });
                        page.Content().PaddingTop(20).Column(col =>
                        {
                            foreach (var intx in interacciones)
                            {
                                col.Item().PaddingTop(15).PaddingBottom(15).Column(c =>
                                {
                                    // Row 1: Tipo, Fecha, Estatus
                                    c.Item().Row(row =>
                                    {
                                        // Badge Tipo (Llamada)
                                        row.AutoItem().Background("#e0e7ff").PaddingVertical(4).PaddingHorizontal(12)
                                           .Text("LLAMADA").FontSize(9).Bold().FontColor("#4338ca");
                                        
                                        // Fecha
                                        DateTime fechaHora = intx.FechaHora ?? intx.fechaHora;
                                        var fechaStr = fechaHora.ToString("d 'de' MMMM 'de' yyyy 'a las' h:mm tt");
                                        row.RelativeItem().PaddingLeft(15).AlignMiddle()
                                           .Text(fechaStr).FontSize(9).SemiBold().FontColor(QuestPDF.Helpers.Colors.Grey.Darken2);

                                        // Badge Estatus
                                        string desc = intx.ResultadoDescripcion ?? intx.resultadoDescripcion;
                                        if (!string.IsNullOrEmpty(desc))
                                        {
                                            row.AutoItem().Background("#f1f5f9").PaddingVertical(4).PaddingHorizontal(12)
                                               .Text(desc.ToUpper()).FontSize(9).Bold().FontColor(QuestPDF.Helpers.Colors.Grey.Darken3);
                                        }
                                    });

                                    // Row 2: Descripcion/Observaciones
                                    string obs = intx.Observaciones ?? intx.observaciones;
                                    c.Item().PaddingTop(10).Text(obs).FontSize(10).FontColor(QuestPDF.Helpers.Colors.Grey.Darken3);
                                    
                                    string cons = intx.NombreConsejero ?? intx.nombreConsejero;
                                    if (!string.IsNullOrEmpty(cons))
                                    {
                                        c.Item().PaddingTop(5).Text($"Por: {cons}").FontSize(8).Italic().FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                    }
                                });

                                col.Item().LineHorizontal(1).LineColor(QuestPDF.Helpers.Colors.Grey.Lighten3);
                            }

                            if (!interacciones.Any())
                            {
                                col.Item().PaddingTop(20).AlignCenter().Text("No hay interacciones registradas.").FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                            }
                        });

                        page.Footer().Column(col =>
                        {
                            col.Item().AlignCenter().Text("Este documento es de uso exclusivo y fue generado por SIVILAB - Sistema de Bolsa de Trabajo y ConsejerÃ­a.").FontSize(7).FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                            if (System.IO.File.Exists(plecaPath))
                            {
                                col.Item().PaddingTop(5).Image(plecaPath);
                            }
                        });
                    });
                });

                using var stream = new System.IO.MemoryStream();
                document.GeneratePdf(stream);
                return File(stream.ToArray(), "application/pdf", $"Reporte_Prospecto_{nombreCompleto.Replace(" ", "_")}.pdf");
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Error al generar el PDF de interacciones", error = ex.Message });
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
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized(new { error = "Usuario no vÃ¡lido." });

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
                return StatusCode(500, new { success = false, message = "Error al registrar interacciÃ³n", error = ex.Message });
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
        // --- FIN MÃ“DULO PROSPECTOS ---
}
}





