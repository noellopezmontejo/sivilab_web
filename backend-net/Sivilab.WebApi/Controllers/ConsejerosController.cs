using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using System.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using Dapper;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;
using Sivilab.WebApi.Services;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ConsejerosController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public ConsejerosController(SivilabDbContext context)
        {
            _context = context;
        }

        // Requests / DTOs
        public class UpdateCitaStatusRequest
        {
            public int CitaId { get; set; }
            public string Estatus { get; set; } = null!;
            public string? Observaciones { get; set; }
        }

        public class CancelarCitaRequest
        {
            public string? Motivo { get; set; }
        }

        public class StartAttentionRequest
        {
            public int BuscadorId { get; set; }
            public int? CitaId { get; set; }
        }

        public class SaveNotesRequest
        {
            public int AtencionId { get; set; }
            public string Comentarios { get; set; } = null!;
        }

        public class CanalizarRequest
        {
            public int BuscadorId { get; set; }
            public int VacanteId { get; set; }
        }

        public class CreateCitaRequest
        {
            public int BuscadorId { get; set; }
            public int CveHorario { get; set; }
            public DateTime Fecha { get; set; }
            public int CveOrigen { get; set; }
            public int? CveUserConsejero { get; set; } // Asignado a
            public int CveUnOperativa { get; set; }
            public int CveTipoCita { get; set; }
            public int ChkEvento { get; set; }
            public int? CveEvento { get; set; }
            public int CveEstatus { get; set; }
            public string? Observaciones { get; set; }
        }

        [HttpGet("empleo")]
        public async Task<IActionResult> GetConsejerosEmpleo([FromQuery] int? cveUnOperativa, [FromQuery] bool forSupervisors = false)
        {
            var list = new List<object>();

            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "dbo.sp_GetConsejerosEmpleo";
                command.CommandType = CommandType.StoredProcedure;

                var p1 = command.CreateParameter();
                p1.ParameterName = "@CveUnOperativa";
                p1.Value = (cveUnOperativa.HasValue && cveUnOperativa.Value > 0) ? cveUnOperativa.Value : (object)DBNull.Value;
                command.Parameters.Add(p1);

                var p2 = command.CreateParameter();
                p2.ParameterName = "@ForSupervisors";
                p2.Value = forSupervisors;
                command.Parameters.Add(p2);

                if (command.Connection.State != ConnectionState.Open)
                {
                    await command.Connection.OpenAsync();
                }

                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        var id = reader["id"] != DBNull.Value ? Convert.ToInt32(reader["id"]) : 0;
                        var aNombre = reader["aNombre"] != DBNull.Value ? reader["aNombre"].ToString()?.Trim() : "";
                        var aPaterno = reader["aPaterno"] != DBNull.Value ? reader["aPaterno"].ToString()?.Trim() : "";
                        var aMaterno = reader["aMaterno"] != DBNull.Value ? reader["aMaterno"].ToString()?.Trim() : "";
                        var uNombre = reader["uNombre"] != DBNull.Value ? reader["uNombre"].ToString()?.Trim() : "";
                        var uUserName = reader["uUserName"] != DBNull.Value ? reader["uUserName"].ToString()?.Trim() : "";
                        var email = reader["email"] != DBNull.Value ? reader["email"].ToString()?.Trim() : "";
                        var activo = reader["activo"] != DBNull.Value ? Convert.ToInt32(reader["activo"]) : 1;

                        string nombre = (!string.IsNullOrWhiteSpace(aNombre) || !string.IsNullOrWhiteSpace(aPaterno))
                            ? string.Join(" ", new[] { aNombre, aPaterno, aMaterno }.Where(s => !string.IsNullOrWhiteSpace(s)))
                            : (!string.IsNullOrWhiteSpace(uNombre) ? uNombre : uUserName);

                        list.Add(new
                        {
                            id,
                            nombre,
                            userName = uUserName,
                            email,
                            activo
                        });
                    }
                }
            }

            return Ok(list);
        }

        [HttpGet("citas")]
        public async Task<IActionResult> GetCitas(
            [FromQuery] int? cveUnOperativa, 
            [FromQuery] string? fechaInicio, 
            [FromQuery] string? fechaFin, 
            [FromQuery] int? seekerId,
            [FromQuery] int? cveConsejero,
            [FromQuery] bool? soloCanalizadas,
            [FromQuery] bool? incluirEliminadas)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            var asociadoIdClaim = User.FindFirst("AsociadoId")?.Value;

            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized(new { error = "No autorizado." });
            }
            int loggedInUserId = int.Parse(userIdClaim);

            var loggedInUser = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == loggedInUserId);
            int idRol = loggedInUser?.IdRol ?? 2;
            bool isAdmin = (idRol == 1);

            int? targetSeekerId = null;
            if (userTypeClaim == "BUSCADOR")
            {
                if (!string.IsNullOrEmpty(asociadoIdClaim) && int.TryParse(asociadoIdClaim, out int sId))
                {
                    targetSeekerId = sId;
                }
                else
                {
                    targetSeekerId = loggedInUserId;
                }
            }
            else if (seekerId.HasValue && seekerId.Value > 0)
            {
                targetSeekerId = seekerId.Value;
            }

            int? targetConsejeroId = null;
            if (!targetSeekerId.HasValue)
            {
                if (cveConsejero.HasValue && cveConsejero.Value > 0)
                {
                    targetConsejeroId = cveConsejero.Value;
                }
                else if (!isAdmin)
                {
                    targetConsejeroId = loggedInUserId;
                }
            }

            DateTime? dtInicio = null;
            if (!string.IsNullOrEmpty(fechaInicio) && DateTime.TryParse(fechaInicio, out DateTime fIni))
            {
                dtInicio = fIni;
            }

            DateTime? dtFin = null;
            if (!string.IsNullOrEmpty(fechaFin) && DateTime.TryParse(fechaFin, out DateTime fEnd))
            {
                dtFin = fEnd;
            }

            int? targetUnOperativa = (cveUnOperativa.HasValue && cveUnOperativa.Value > 0) ? cveUnOperativa.Value : null;

            var appointmentsMap = new Dictionary<int, dynamic>();

            using (var connection = new SqlConnection(_context.Database.GetConnectionString()))
            {
                await connection.OpenAsync();

                // 1. Consultar sp_Consejeros_GetCitas
                var spParams = new DynamicParameters();
                spParams.Add("@CveUnOperativa", targetUnOperativa);
                spParams.Add("@CveConsejero", targetConsejeroId);
                spParams.Add("@CveSolicitante", targetSeekerId);
                spParams.Add("@FechaInicio", dtInicio);
                spParams.Add("@FechaFin", dtFin);

                var asignadasRows = await connection.QueryAsync<dynamic>(
                    "sp_Consejeros_GetCitas", 
                    spParams, 
                    commandType: CommandType.StoredProcedure
                );

                foreach (var r in asignadasRows)
                {
                    int id = Convert.ToInt32(r.Id);
                    int statusId = r.CveEstatusCita != null ? Convert.ToInt32(r.CveEstatusCita) : 1;
                    if (statusId == 7 && !(incluirEliminadas ?? false))
                    {
                        continue; // No mostrar citas eliminadas en agenda normal
                    }

                    string estatusTexto = statusId switch
                    {
                        1 => "Pendiente",
                        2 => "Atendido",
                        3 => "Cancelado",
                        4 => "En Espera",
                        5 => "No se presentó",
                        6 => "No contesto la llamada",
                        7 => "Eliminada",
                        _ => r.Estatus != null ? r.Estatus.ToString() : "Pendiente"
                    };
                    
                    var obsText = r.Observaciones != null ? r.Observaciones.ToString() : "";
                    var obsList = new List<object>();
                    if (!string.IsNullOrWhiteSpace(obsText))
                    {
                        obsList.Add(new
                        {
                            id = 1,
                            fecha = r.Fecha != null ? r.Fecha.ToString() : "",
                            texto = obsText,
                            cveUser = r.ConsejeroId != null ? Convert.ToInt32(r.ConsejeroId) : (int?)null
                        });
                    }

                    appointmentsMap[id] = new
                    {
                        id = id,
                        fecha = r.Fecha != null ? r.Fecha.ToString() : "",
                        hora = r.Hora != null ? r.Hora.ToString() : "10:00 AM",
                        tipoCita = r.TipoCita != null ? r.TipoCita.ToString() : "Seguimiento",
                        estatus = estatusTexto,
                        cveUnOperativa = r.CveUnOperativa != null ? Convert.ToInt32(r.CveUnOperativa) : 1,
                        cveTipoCita = r.CveTipoCita != null ? Convert.ToInt32(r.CveTipoCita) : 1,
                        cveOrigenAtencion = r.CveOrigenAtencion != null ? Convert.ToInt32(r.CveOrigenAtencion) : 1,
                        cveEstatusCita = statusId,
                        chkEvento = r.ChkEvento != null ? Convert.ToInt32(r.ChkEvento) : 0,
                        cveEvento = r.CveEvento != null ? Convert.ToInt32(r.CveEvento) : (int?)null,
                        fechaCanalizado = r.FechaCanalizado != null ? r.FechaCanalizado.ToString() : null,
                        cveUserCanalizo = r.CveUserCanalizo != null ? r.CveUserCanalizo.ToString()?.Trim() : null,
                        buscador = r.BuscadorId != null ? new
                        {
                            id = Convert.ToInt32(r.BuscadorId),
                            nombre = r.BuscadorNombre != null ? r.BuscadorNombre.ToString() : "",
                            paterno = r.BuscadorPaterno != null ? r.BuscadorPaterno.ToString() : "",
                            materno = r.BuscadorMaterno != null ? r.BuscadorMaterno.ToString() : "",
                            curp = r.BuscadorCurp != null ? r.BuscadorCurp.ToString() : ""
                        } : null,
                        consejero = r.ConsejeroId != null ? new
                        {
                            id = Convert.ToInt32(r.ConsejeroId),
                            nombre = r.ConsejeroNombre != null ? r.ConsejeroNombre.ToString() : "",
                            email = r.ConsejeroEmail != null ? r.ConsejeroEmail.ToString() : ""
                        } : null,
                        consejeroEnvio = r.CreadoPorNombre != null ? r.CreadoPorNombre.ToString() : "Sistema",
                        creadoPor = r.CreadoPorId != null ? new
                        {
                            id = Convert.ToInt32(r.CreadoPorId),
                            nombre = r.CreadoPorNombre != null ? r.CreadoPorNombre.ToString() : "",
                            userName = r.CreadoPorUserName != null ? r.CreadoPorUserName.ToString() : "",
                            email = r.CreadoPorEmail != null ? r.CreadoPorEmail.ToString() : "",
                            rol = r.CreadoPorRol != null ? r.CreadoPorRol.ToString() : ""
                        } : null,
                        observaciones = obsText,
                        observacionesList = obsList
                    };
                }

                // 2. Si se consulta un consejero específico (o el usuario conectado), consultar citas generadas/capturadas por él
                if (targetConsejeroId.HasValue && !targetSeekerId.HasValue)
                {
                    try
                    {
                        var ccParams = new DynamicParameters();
                        ccParams.Add("@ConsejeroCapturaId", targetConsejeroId.Value);
                        ccParams.Add("@ConsejeroCanalizadoId", (int?)null);
                        ccParams.Add("@FechaInicio", dtInicio);
                        ccParams.Add("@FechaFin", dtFin);

                        var generadasRows = await connection.QueryAsync<dynamic>(
                            "SP_GetCallCenterCitasList", 
                            ccParams, 
                            commandType: CommandType.StoredProcedure
                        );

                        foreach (var g in generadasRows)
                        {
                            int id = Convert.ToInt32(g.CitaId);
                            if (!appointmentsMap.ContainsKey(id))
                            {
                                int intEstatus = g.Estatus != null ? Convert.ToInt32(g.Estatus) : 1;
                                string estatusStr = intEstatus == 2 ? "Atendido" : intEstatus == 3 ? "Cancelado" : "Pendiente";
                                
                                string fechaStr = "";
                                if (g.FechaCita != null)
                                {
                                    if (DateTime.TryParse(g.FechaCita.ToString(), out DateTime dtCita))
                                    {
                                        fechaStr = dtCita.ToString("yyyy-MM-dd");
                                    }
                                    else
                                    {
                                        fechaStr = g.FechaCita.ToString();
                                    }
                                }

                                string obsGText = g.Observaciones != null ? g.Observaciones.ToString() : "";
                                var obsGList = new List<object>();
                                if (!string.IsNullOrWhiteSpace(obsGText))
                                {
                                    obsGList.Add(new
                                    {
                                        id = 1,
                                        fecha = fechaStr,
                                        texto = obsGText,
                                        cveUser = g.ConsejeroCapturaId != null ? Convert.ToInt32(g.ConsejeroCapturaId) : (int?)null
                                    });
                                }

                                appointmentsMap[id] = new
                                {
                                    id = id,
                                    fecha = fechaStr,
                                    hora = g.Horario != null && !string.IsNullOrWhiteSpace(g.Horario.ToString()) ? g.Horario.ToString() : "10:00 AM",
                                    tipoCita = "Seguimiento",
                                    estatus = estatusStr,
                                    cveUnOperativa = 1,
                                    cveTipoCita = 1,
                                    cveOrigenAtencion = 1,
                                    cveEstatusCita = intEstatus,
                                    chkEvento = 0,
                                    cveEvento = (int?)null,
                                    fechaCanalizado = fechaStr,
                                    cveUserCanalizo = g.ConsejeroCapturaId != null ? g.ConsejeroCapturaId.ToString() : null,
                                    buscador = g.SolicitanteId != null ? new
                                    {
                                        id = Convert.ToInt32(g.SolicitanteId),
                                        nombre = g.SolicitanteNombre != null ? g.SolicitanteNombre.ToString() : "",
                                        paterno = "",
                                        materno = "",
                                        curp = g.Curp != null ? g.Curp.ToString() : ""
                                    } : null,
                                    consejero = g.ConsejeroCanalizadoId != null ? new
                                    {
                                        id = Convert.ToInt32(g.ConsejeroCanalizadoId),
                                        nombre = g.ConsejeroCanalizadoNombre != null ? g.ConsejeroCanalizadoNombre.ToString() : "",
                                        email = ""
                                    } : null,
                                    consejeroEnvio = g.ConsejeroCapturaNombre != null ? g.ConsejeroCapturaNombre.ToString() : "Sistema",
                                    creadoPor = g.ConsejeroCapturaId != null ? new
                                    {
                                        id = Convert.ToInt32(g.ConsejeroCapturaId),
                                        nombre = g.ConsejeroCapturaNombre != null ? g.ConsejeroCapturaNombre.ToString() : "",
                                        userName = "",
                                        email = "",
                                        rol = "Consejero"
                                    } : null,
                                    observaciones = obsGText,
                                    observacionesList = obsGList
                                };
                            }
                        }
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"Nota: Error al consultar citas generadas desde SP_GetCallCenterCitasList: {ex.Message}");
                    }
                }
            }

            var resultList = appointmentsMap.Values.AsEnumerable();

            // Filtrar si el usuario pide exclusivamente las canalizadas/generadas por él
            if (soloCanalizadas == true && targetConsejeroId.HasValue)
            {
                resultList = resultList.Where(a => 
                    (a.creadoPor != null && a.creadoPor.id == targetConsejeroId.Value) ||
                    (a.cveUserCanalizo != null && a.cveUserCanalizo == targetConsejeroId.Value.ToString())
                );
            }

            var sortedResult = resultList
                .OrderByDescending(a => (string)a.fecha)
                .ThenByDescending(a => (int)a.id)
                .ToList();

            return Ok(sortedResult);
        }

        [HttpPut("citas/status")]
        public async Task<IActionResult> UpdateCitaStatus([FromBody] UpdateCitaStatusRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int? userId = int.TryParse(userIdStr, out int uid) ? uid : null;

            int intEstatus = 1;
            string estatusUpper = (request.Estatus ?? "").ToUpperInvariant().Trim();

            if (estatusUpper == "ATENDIDO" || estatusUpper == "ATENDIDA" || request.Estatus == "2") intEstatus = 2;
            else if (estatusUpper == "CANCELADO" || estatusUpper == "CANCELADA" || request.Estatus == "3") intEstatus = 3;
            else if (estatusUpper == "EN ESPERA" || request.Estatus == "4") intEstatus = 4;
            else if (estatusUpper == "NO SE PRESENTÓ" || estatusUpper == "NO SE PRESENTO" || request.Estatus == "5") intEstatus = 5;
            else if (estatusUpper == "NO CONTESTO" || estatusUpper == "NO CONTESTÓ LA LLAMADA" || request.Estatus == "6") intEstatus = 6;
            else if (estatusUpper == "ELIMINADO" || estatusUpper == "ELIMINADA" || request.Estatus == "7") intEstatus = 7;
            else if (estatusUpper == "PENDIENTE" || estatusUpper == "ACTIVA" || request.Estatus == "1") intEstatus = 1;

            string obs = !string.IsNullOrWhiteSpace(request.Observaciones) 
                ? request.Observaciones 
                : $"Cambio de estatus a {request.Estatus}";

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_ActualizarEstatusCita @CveAtencion = @p0, @CveEstatusCita = @p1, @Observaciones = @p2, @CveUser = @p3",
                request.CitaId, intEstatus, obs, (object?)userId ?? DBNull.Value
            );

            return Ok(new { message = "Estatus de la cita actualizado correctamente.", estatus = intEstatus });
        }

        [HttpPut("citas/{id}/cancelar")]
        public async Task<IActionResult> CancelarCita(int id, [FromBody] CancelarCitaRequest? request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int? userId = int.TryParse(userIdStr, out int uid) ? uid : null;
            string motivo = !string.IsNullOrWhiteSpace(request?.Motivo) ? request.Motivo : "Cancelación de cita";

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_ActualizarEstatusCita @CveAtencion = @p0, @CveEstatusCita = @p1, @Observaciones = @p2, @CveUser = @p3",
                id, 3, motivo, (object?)userId ?? DBNull.Value
            );

            return Ok(new { message = "Cita cancelada correctamente." });
        }

        [HttpDelete("citas/{id}")]
        public async Task<IActionResult> EliminarCita(int id, [FromQuery] string? motivo)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int? userId = int.TryParse(userIdStr, out int uid) ? uid : null;
            string obs = !string.IsNullOrWhiteSpace(motivo) ? motivo : "Eliminación de cita";

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_ActualizarEstatusCita @CveAtencion = @p0, @CveEstatusCita = @p1, @Observaciones = @p2, @CveUser = @p3",
                id, 7, obs, (object?)userId ?? DBNull.Value
            );

            return Ok(new { message = "Cita eliminada correctamente." });
        }

        [HttpPut("citas/{id}")]
        public async Task<IActionResult> ActualizarCita(int id, [FromBody] UpdateCitaRequest request)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            var asociadoIdClaim = User.FindFirst("AsociadoId")?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            var roleClaims = User.Claims.Where(c => c.Type == System.Security.Claims.ClaimTypes.Role || c.Type == "rol" || c.Type == "Role").Select(c => c.Value).ToList();
            
            var cita = await _context.AtencionesSolicitante.FirstOrDefaultAsync(c => c.CveAtencion == id);
            if (cita == null) return NotFound(new { error = "Cita no encontrada." });

            // Solo denegar si es un perfil externo (Buscador o Empresa)
            if (userTypeClaim == "BUSCADOR" || userTypeClaim == "EMPRESA")
            {
                return Forbid();
            }

            // Using SP as per rules.
            var pCveAtencion = new Microsoft.Data.SqlClient.SqlParameter("@CveAtencion", id);
            var pFecha = new Microsoft.Data.SqlClient.SqlParameter("@Fecha", request.Fecha);
            var pCveTipoCita = new Microsoft.Data.SqlClient.SqlParameter("@CveTipoCita", request.CveTipoCita);
            var pCveOrigenAtencion = new Microsoft.Data.SqlClient.SqlParameter("@CveOrigenAtencion", request.CveOrigenAtencion ?? (object)DBNull.Value);
            var pCveEstatusCita = new Microsoft.Data.SqlClient.SqlParameter("@CveEstatusCita", request.CveEstatusCita ?? (object)DBNull.Value);
            
            object cveUserValue = DBNull.Value;
            if (request.CveUser.HasValue && request.CveUser.Value > 0)
            {
                cveUserValue = request.CveUser.Value;
            }
            else if (!string.IsNullOrEmpty(asociadoIdClaim) && int.TryParse(asociadoIdClaim, out int aid))
            {
                cveUserValue = aid;
            }
            else if (!string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int uid))
            {
                cveUserValue = uid;
            }
            var pCveUser = new Microsoft.Data.SqlClient.SqlParameter("@CveUser", cveUserValue);
            
            var pCveUnOperativa = new Microsoft.Data.SqlClient.SqlParameter("@CveUnOperativa", request.CveUnOperativa ?? (object)DBNull.Value);

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_ActualizarCita @CveAtencion, @Fecha, @CveTipoCita, @CveOrigenAtencion, @CveEstatusCita, @CveUser, @CveUnOperativa",
                pCveAtencion, pFecha, pCveTipoCita, pCveOrigenAtencion, pCveEstatusCita, pCveUser, pCveUnOperativa
            );

            return Ok(new { message = "Cita actualizada correctamente." });
        }

        [HttpPost("citas/{id}/observaciones")]
        public async Task<IActionResult> AddObservacionCita(int id, [FromBody] UpdateObservacionRequest request)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (userIdClaim == null || !int.TryParse(userIdClaim, out int cveUser))
            {
                return Unauthorized(new { error = "Usuario no autenticado o token inválido." });
            }

            try
            {
                var cita = await _context.AtencionesSolicitante.FirstOrDefaultAsync(a => a.CveAtencion == id);
                if (cita == null)
                {
                    return NotFound(new { error = "Cita o atención no encontrada." });
                }

                int cveSolicitante = cita.CveSolicitante ?? 0;
                int cveEstatusCita = cita.CveEstatusCita ?? 1;

                await _context.Database.ExecuteSqlRawAsync(
                    "EXEC sp_AgregarObservacion @CveAtencion = {0}, @CveSolicitante = {1}, @Observacion = {2}, @CveEstatusCita = {3}, @CveUser = {4}",
                    id, cveSolicitante, request.Observacion, cveEstatusCita, cveUser
                );

                return Ok(new { success = true, message = "Observación agregada correctamente a la cita." });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error al registrar observación: {ex.Message}");
                return StatusCode(500, new { error = "Ocurrió un error al intentar agregar la observación." });
            }
        }

        [HttpPut("observaciones/{id}")]
        public async Task<IActionResult> ActualizarObservacion(int id, [FromBody] UpdateObservacionRequest request)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            var asociadoIdClaim = User.FindFirst("AsociadoId")?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            var roleClaims = User.Claims.Where(c => c.Type == System.Security.Claims.ClaimTypes.Role || c.Type == "rol" || c.Type == "Role").Select(c => c.Value).ToList();

            var observacion = await _context.SolicitantesObservacion.FirstOrDefaultAsync(o => o.CveObservacion == id);
            if (observacion == null) return NotFound(new { error = "Observación no encontrada." });

            // Solo denegar si es un perfil externo (Buscador o Empresa)
            if (userTypeClaim == "BUSCADOR" || userTypeClaim == "EMPRESA")
            {
                return Forbid();
            }

            int currentUserId = !string.IsNullOrEmpty(asociadoIdClaim) && int.TryParse(asociadoIdClaim, out int aId)
                ? aId
                : (int.TryParse(userIdClaim, out int uId) ? uId : 1);
            
            var pCveObservacion = new Microsoft.Data.SqlClient.SqlParameter("@CveObservacion", id);
            var pObservacion = new Microsoft.Data.SqlClient.SqlParameter("@Observacion", request.Observacion);
            var pCveUserUltimo = new Microsoft.Data.SqlClient.SqlParameter("@CveUserUltimo", currentUserId);

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_ActualizarObservacion @CveObservacion, @Observacion, @CveUserUltimo",
                pCveObservacion, pObservacion, pCveUserUltimo
            );

            return Ok(new { message = "Observación actualizada correctamente." });
        }

        [HttpPost("attention/start")]
        public async Task<IActionResult> StartAttention([FromBody] StartAttentionRequest request)
        {
            var seeker = await _context.Solicitantes
                .FirstOrDefaultAsync(s => s.CveSolicitante == request.BuscadorId);

            if (seeker == null)
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }

            AtencionSolicitante atencion;

            // 1. If CitaId is provided, mark appointment as Atendido (2) and reuse it
            if (request.CitaId.HasValue)
            {
                var cita = await _context.AtencionesSolicitante.FirstOrDefaultAsync(c => c.CveAtencion == request.CitaId.Value);
                if (cita != null)
                {
                    cita.CveEstatusCita = 2; // Atendido
                    var userNameClaim = User.FindFirst(ClaimTypes.Name)?.Value;
                    if (!string.IsNullOrEmpty(userNameClaim) && string.IsNullOrEmpty(cita.Consejera))
                    {
                        cita.Consejera = userNameClaim;
                    }
                    atencion = cita;
                }
                else
                {
                    var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                    var userNameClaim = User.FindFirst(ClaimTypes.Name)?.Value ?? "Consejera Sivilab";
                    int userId = !string.IsNullOrEmpty(userIdClaim) ? int.Parse(userIdClaim) : 1;

                    atencion = new AtencionSolicitante
                    {
                        CveSolicitante = request.BuscadorId,
                        CveUser = userId,
                        Consejera = userNameClaim,
                        Fecha = DateTime.Today,
                        FechaRegistro = DateTime.Today,
                        Hora = DateTime.Now.ToString("hh:mm tt"),
                        CveEstatusCita = 2,
                        CveTipoCita = 1,
                        CveExpediente = 1
                    };
                    _context.AtencionesSolicitante.Add(atencion);
                }
            }
            else
            {
                // 2. Extract counselor name/userId from Claims and create a new attention record
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                var userNameClaim = User.FindFirst(ClaimTypes.Name)?.Value ?? "Consejera Sivilab";
                int userId = !string.IsNullOrEmpty(userIdClaim) ? int.Parse(userIdClaim) : 1;

                atencion = new AtencionSolicitante
                {
                    CveSolicitante = request.BuscadorId,
                    CveUser = userId,
                    Consejera = userNameClaim,
                    Fecha = DateTime.Today,
                    FechaRegistro = DateTime.Today,
                    Hora = DateTime.Now.ToString("hh:mm tt"),
                    CveEstatusCita = 2,
                    CveTipoCita = 1,
                    CveExpediente = 1
                };
                _context.AtencionesSolicitante.Add(atencion);
            }

            await _context.SaveChangesAsync();

            // 4. Look up catalog descriptions for seeker
            string ocupacionDesc = "Sin Ocupación Registrada";
            if (!string.IsNullOrEmpty(seeker.CveOcupacion) && decimal.TryParse(seeker.CveOcupacion, out decimal cveOcupDec))
            {
                var ocup = await _context.CatOcupaciones.FirstOrDefaultAsync(o => o.CveOcupacion == cveOcupDec);
                if (ocup != null && !string.IsNullOrEmpty(ocup.Descripcion))
                {
                    ocupacionDesc = ocup.Descripcion;
                }
            }

            string escolaridadDesc = "Sin Escolaridad Registrada";
            if (seeker.CveEscolaridad.HasValue)
            {
                short escKey = (short)seeker.CveEscolaridad.Value;
                var esc = await _context.CatEscolaridades.FirstOrDefaultAsync(e => e.CveEscolaridad == escKey);
                if (esc != null && !string.IsNullOrEmpty(esc.Descripcion))
                {
                    escolaridadDesc = esc.Descripcion;
                }
            }

            string municipioNombre = "Coatzacoalcos, Ver.";
            if (seeker.CveMunicipio.HasValue)
            {
                float munKey = (float)seeker.CveMunicipio.Value;
                var mun = await _context.CatMunicipios.FirstOrDefaultAsync(m => m.CveMunicipios == munKey);
                if (mun != null && !string.IsNullOrEmpty(mun.Nombre))
                {
                    municipioNombre = mun.Nombre;
                }
            }

            // 5. Get historical observations
            var historial = await _context.SolicitantesObservacion
                .Where(o => o.CveSolicitante == request.BuscadorId)
                .OrderByDescending(o => o.Fecha)
                .ThenByDescending(o => o.CveObservacion)
                .Select(o => new
                {
                    fecha = o.Fecha != null ? o.Fecha.Value.ToString("yyyy-MM-dd") : "",
                    comentarios = o.Observacion ?? ""
                })
                .ToListAsync();

            return Ok(new
            {
                buscador = new
                {
                    id = seeker.CveSolicitante,
                    nombre = seeker.Nombre,
                    paterno = seeker.Paterno,
                    materno = seeker.Materno,
                    curp = seeker.Curp,
                    email = seeker.Email,
                    telefono = seeker.Telefono,
                    folio = seeker.Folio,
                    publicarBUE = seeker.PublicarBUE,
                    ocupacionPrincipal = new { descripcion = ocupacionDesc },
                    escolaridad = new { descripcion = escolaridadDesc },
                    municipio = new { nombre = municipioNombre }
                },
                historial = historial,
                atencionId = atencion.CveAtencion
            });
        }

        [HttpPut("attention/notes")]
        public async Task<IActionResult> SaveNotasSession([FromBody] SaveNotesRequest request)
        {
            var atencion = await _context.AtencionesSolicitante
                .FirstOrDefaultAsync(a => a.CveAtencion == request.AtencionId);

            if (atencion == null)
            {
                return NotFound(new { error = "Sesión de atención no encontrada." });
            }

            var observacion = new SolicitanteObservacion
            {
                CveAtencion = request.AtencionId,
                CveSolicitante = atencion.CveSolicitante,
                Fecha = DateTime.Today,
                Hora = DateTime.Now.ToString("hh:mm tt"),
                Observacion = request.Comentarios,
                CveUser = atencion.CveUser,
                CveEstatus = 1
            };

            _context.SolicitantesObservacion.Add(observacion);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Notas de atención guardadas con éxito." });
        }

        [HttpPost("canalizar")]
        public async Task<IActionResult> CanalizarManual([FromBody] CanalizarRequest request)
        {
            if (request == null || request.BuscadorId <= 0 || request.VacanteId <= 0)
            {
                return BadRequest(new { error = "Datos de canalización incompletos o inválidos." });
            }

            var vacante = await _context.Vacantes.FirstOrDefaultAsync(v => v.CveVacante == request.VacanteId);
            if (vacante == null)
            {
                return NotFound(new { error = "Vacante no encontrada." });
            }

            var buscador = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == request.BuscadorId);
            if (buscador == null)
            {
                return NotFound(new { error = "Candidato no encontrado." });
            }

            bool vacanteVerificada = vacante.PublicarBUE || vacante.Estatus == 8 || vacante.Estatus == 7 || vacante.Estatus == 9;
            bool candidatoVerificado = buscador.PublicarBUE;
            if (!vacanteVerificada && !candidatoVerificado)
            {
                return BadRequest(new { error = "No se puede canalizar o postular: la oferta debe tener certificación (BUET, Solo Colocación o Bolsa Interna) y el candidato debe contar con certificado BUET." });
            }
            if (!vacanteVerificada)
            {
                return BadRequest(new { error = "No se puede canalizar o postular: la oferta debe contar con certificación (BUET, Solo Colocación o Bolsa Interna)." });
            }
            if (!candidatoVerificado)
            {
                return BadRequest(new { error = "No se puede canalizar o postular: el candidato debe contar con el certificado BUET." });
            }

            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            int currentUserId = 0;
            string userName = "";

            if (!string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int uid))
            {
                currentUserId = uid;
                var user = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == uid);
                if (user != null)
                {
                    userName = user.UserName ?? "";
                }
            }

            // Asegurar que el buscador tenga atención activa para hoy y pase sp_GenerarPostulacion
            var hoy = DateTime.Today;
            var atencionHoy = await _context.AtencionesSolicitante
                .Where(a => a.CveSolicitante == request.BuscadorId && a.Fecha.HasValue && a.Fecha.Value.Date == hoy)
                .OrderByDescending(a => a.CveAtencion)
                .FirstOrDefaultAsync();

            int estatusOriginal = 1;
            bool creadaHoy = false;

            if (atencionHoy == null)
            {
                atencionHoy = new AtencionSolicitante
                {
                    CveSolicitante = request.BuscadorId,
                    CveUser = currentUserId > 0 ? currentUserId : 1,
                    Consejera = !string.IsNullOrEmpty(userName) ? userName : "Consejero Sivilab",
                    Fecha = hoy,
                    FechaRegistro = hoy,
                    Hora = DateTime.Now.ToString("hh:mm tt"),
                    CveEstatusCita = 1, // Se requiere en 1 para que sp_GenerarPostulacion lo valide con éxito
                    CveTipoCita = 1,
                    CveExpediente = 1
                };
                _context.AtencionesSolicitante.Add(atencionHoy);
                await _context.SaveChangesAsync();
                creadaHoy = true;
            }
            else if (atencionHoy.CveEstatusCita != 1)
            {
                estatusOriginal = atencionHoy.CveEstatusCita.GetValueOrDefault(1);
                atencionHoy.CveEstatusCita = 1;
                await _context.SaveChangesAsync();
            }

            // Asegurar que el buscador tenga una solicitud de trabajo activa (Estatus = 1)
            var activeSol = await _context.Solicitudes
                .FirstOrDefaultAsync(s => s.CveSolicitante == request.BuscadorId && s.Estatus == 1);
            if (activeSol == null)
            {
                var anySol = await _context.Solicitudes
                    .Where(s => s.CveSolicitante == request.BuscadorId)
                    .OrderByDescending(s => s.CveSolicitud)
                    .FirstOrDefaultAsync();

                if (anySol != null)
                {
                    anySol.Estatus = 1;
                    await _context.SaveChangesAsync();
                }
            }

            // Asegurar que la vacante exista, esté vigente y tenga al menos 1 plaza registrada
            var vacanteTarget = await _context.Vacantes.FirstOrDefaultAsync(v => v.CveVacante == request.VacanteId);
            if (vacanteTarget == null)
            {
                return NotFound(new { error = "La vacante no existe." });
            }

            if ((vacanteTarget.Vigencia != null && vacanteTarget.Vigencia.Value.Date < hoy.Date) || vacanteTarget.Estatus == 4)
            {
                return BadRequest(new { error = "No es posible canalizar candidatos a una vacante cuya vigencia ha expirado." });
            }

            if (vacanteTarget.NoPlazas == null || vacanteTarget.NoPlazas <= 0)
            {
                vacanteTarget.NoPlazas = 1;
                await _context.SaveChangesAsync();
            }

            var pCveSolicitante = new Microsoft.Data.SqlClient.SqlParameter("@CveSolicitante", request.BuscadorId);
            var pCveVacante = new Microsoft.Data.SqlClient.SqlParameter("@CveVacante", request.VacanteId);
            var pCveUser = new Microsoft.Data.SqlClient.SqlParameter("@CveUser", currentUserId);
            var pNombreUsuario = new Microsoft.Data.SqlClient.SqlParameter("@NombreUsuario", userName ?? (object)DBNull.Value);
            
            var pCveEnvio = new Microsoft.Data.SqlClient.SqlParameter
            {
                ParameterName = "@CveEnvio",
                SqlDbType = System.Data.SqlDbType.Int,
                Direction = System.Data.ParameterDirection.Output
            };

            var pMensajeError = new Microsoft.Data.SqlClient.SqlParameter
            {
                ParameterName = "@MensajeError",
                SqlDbType = System.Data.SqlDbType.NVarChar,
                Size = -1,
                Direction = System.Data.ParameterDirection.Output
            };

            await _context.Database.ExecuteSqlRawAsync(
                "EXEC sp_GenerarPostulacion @CveSolicitante, @CveVacante, @CveUser, @NombreUsuario, @CveEnvio OUTPUT, @MensajeError OUTPUT",
                pCveSolicitante, pCveVacante, pCveUser, pNombreUsuario, pCveEnvio, pMensajeError
            );

            string errorMessage = (pMensajeError.Value as string) ?? "";
            int newEnvioId = (pCveEnvio.Value != DBNull.Value) ? (int)pCveEnvio.Value : 0;

            if (!string.IsNullOrEmpty(errorMessage))
            {
                // Si ocurrió un error y la atención ya existía previamente con otro estatus, restaurar su estatus
                if (atencionHoy != null && !creadaHoy && estatusOriginal != 1)
                {
                    atencionHoy.CveEstatusCita = estatusOriginal;
                    await _context.SaveChangesAsync();
                }

                if (errorMessage == "DUPLICADO")
                {
                    return BadRequest(new { error = "El buscador ya se encuentra postulado a esta vacante.", envioId = newEnvioId });
                }
                return BadRequest(new { error = errorMessage });
            }

            if (newEnvioId == 0)
            {
                return StatusCode(500, new { error = "No se pudo generar la postulación por un error desconocido en la base de datos." });
            }

            // Postulación generada exitosamente: marcar atención como Atendida (2)
            if (atencionHoy != null)
            {
                atencionHoy.CveEstatusCita = 2; // Atendida
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = "Canalización generada con éxito.", envioId = newEnvioId });
        }

        [HttpGet("canalizar/{id}/talon")]
        public async Task<IActionResult> GetTalonCanalizacion(int id)
        {
            try
            {
                var pId = new SqlParameter("@CveEnvio", id);
                TalonCanalizacionDto? talon = null;

                try
                {
                    talon = (await _context.Database.SqlQueryRaw<TalonCanalizacionDto>(
                        "EXEC [dbo].[sp_GetTalonCanalizacion] @CveEnvio", pId
                    ).ToListAsync()).FirstOrDefault();
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"sp_GetTalonCanalizacion fallback: {ex.Message}");
                    
                    var sqlFallback = @"
                        SELECT TOP 1
                            es.CveEnvio,
                            CONCAT(RTRIM(s.Nombre), ' ', RTRIM(s.Paterno), ' ', ISNULL(RTRIM(s.Materno), '')) AS CandidatoNombre,
                            ISNULL(v.PuestoOfrecido, 'PUESTO CONFIDENCIAL') AS Puesto,
                            'POST-' + CAST(es.CveSolicitante AS VARCHAR) + '-' + CAST(es.CveVacante AS VARCHAR) AS Folio,
                            ISNULL(e.Nombre, 'Empresa Confidencial') AS EmpresaNombre,
                            LTRIM(RTRIM(ISNULL(e.Direccion, '') + CASE WHEN e.NumExterior IS NOT NULL AND e.NumExterior != '' THEN ', ' + e.NumExterior ELSE '' END)) AS EmpresaDireccion,
                            e.Telefono AS EmpresaTelefono,
                            e.Email AS EmpresaEmail,
                            ISNULL(un.Nombre, 'UNIDAD DE ENLACE TUXTLA GUTIERREZ') AS UnidadEnlace,
                            un.Direccion AS UnidadDireccion,
                            un.Telefonos AS UnidadTelefono,
                            un.DireccionHojaEnvio AS DireccionHojaEnvio,
                            CASE 
                                WHEN (uEnv.IdRol = 6 OR uEnv.Rol LIKE '%Apoyo%' OR awEnv.Role = 'Apoyo_Consejero') AND uSup.CveUser IS NOT NULL THEN
                                    COALESCE(
                                        NULLIF(LTRIM(RTRIM(uSup.Nombre)), ''),
                                        NULLIF(LTRIM(RTRIM(ISNULL(awSup.Nombre, '') + ' ' + ISNULL(awSup.Paterrno, '') + ' ' + ISNULL(awSup.Materno, ''))), ''),
                                        uSup.user_name
                                    )
                                ELSE
                                    COALESCE(
                                        NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
                                        NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
                                        uEnv.user_name,
                                        'CONSEJERO DE EMPLEO'
                                    )
                            END AS ConsejeroNombre
                        FROM EnvioSeguimiento es
                        LEFT JOIN Solicitante s ON es.CveSolicitante = s.CveSolicitante
                        LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
                        LEFT JOIN CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
                        LEFT JOIN Users uEnv ON (es.CveUserEnvio = uEnv.CveUser OR es.CveConsejeroEnvio2 = uEnv.CveUser OR es.CveConsejeroEnvio = uEnv.user_name)
                        LEFT JOIN Acceso_Web awEnv ON uEnv.user_name = awEnv.UserName
                        LEFT JOIN Users uSup ON (uEnv.IdRol = 6 OR uEnv.Rol LIKE '%Apoyo%' OR awEnv.Role = 'Apoyo_Consejero') AND uEnv.CveConsejero = uSup.CveUser
                        LEFT JOIN Acceso_Web awSup ON uSup.user_name = awSup.UserName
                        LEFT JOIN CatUnOperativa un ON un.CveUnOperativa = COALESCE(uSup.CveUnOperativa, uEnv.CveUnOperativa, v.CveUnOpertiva)
                        WHERE es.CveEnvio = @CveEnvio;
                    ";

                    var pFallback = new SqlParameter("@CveEnvio", id);
                    talon = (await _context.Database.SqlQueryRaw<TalonCanalizacionDto>(sqlFallback, pFallback).ToListAsync()).FirstOrDefault();
                }

                if (talon == null)
                {
                    return NotFound(new { error = "Envio/Postulación no encontrado." });
                }

                var unidadEnlace = (talon.UnidadEnlace ?? "UNIDAD DE ENLACE TUXTLA GUTIERREZ").Trim();
                var lugarExpedicion = !string.IsNullOrWhiteSpace(talon.DireccionHojaEnvio)
                    ? talon.DireccionHojaEnvio.Trim()
                    : "TUXTLA GUTIERREZ, CHIAPAS";

                return Ok(new
                {
                    fechaStr = DateTime.Today.ToString("dd 'de' MMMM 'de' yyyy", new System.Globalization.CultureInfo("es-MX")),
                    empresaNombre = talon.EmpresaNombre ?? "Empresa Confidencial",
                    empresaDireccion = talon.EmpresaDireccion ?? "",
                    empresaTelefono = talon.EmpresaTelefono,
                    empresaEmail = talon.EmpresaEmail,
                    unidadEnlace,
                    lugarExpedicion,
                    unidadDireccion = talon.UnidadDireccion?.Trim() ?? "",
                    unidadTelefono = talon.UnidadTelefono?.Trim() ?? "",
                    candidatoNombre = talon.CandidatoNombre?.ToUpper() ?? "",
                    puesto = talon.Puesto?.ToUpper() ?? "PUESTO CONFIDENCIAL",
                    folio = talon.Folio ?? $"POST-{id}",
                    consejeroNombre = talon.ConsejeroNombre?.ToUpper() ?? "CONSEJERO DE EMPLEO"
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error GetTalonCanalizacion: {ex.Message}");
                return StatusCode(500, $"Error al obtener datos del talón: {ex.Message}");
            }
        }

        public static async Task<double> GetHorasMinimasColocacionAsync(SivilabDbContext context)
        {
            try
            {
                var conn = context.Database.GetDbConnection();
                var shouldClose = conn.State != System.Data.ConnectionState.Open;
                if (shouldClose) await conn.OpenAsync();
                try
                {
                    using var cmd = conn.CreateCommand();
                    cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Obtener";
                    cmd.CommandType = System.Data.CommandType.StoredProcedure;
                    var pClave = cmd.CreateParameter();
                    pClave.ParameterName = "@Clave";
                    pClave.Value = "HORAS_MINIMAS_COLOCACION";
                    cmd.Parameters.Add(pClave);

                    var result = await cmd.ExecuteScalarAsync();
                    if (result != null && result != DBNull.Value &&
                        double.TryParse(result.ToString(), System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out var parsed) &&
                        parsed >= 0)
                    {
                        return parsed;
                    }
                }
                finally
                {
                    if (shouldClose) await conn.CloseAsync();
                }
            }
            catch
            {
                // Respaldo de 72 horas si falla la lectura
            }
            return 72.0;
        }

        public static string? ValidateMin72HoursColocacion(EnvioSeguimiento envio, double minHours = 72.0)
        {
            if (minHours <= 0) return null;
            if (!envio.FechaEnvio.HasValue) return null;
            DateTime fechaPostulacion = envio.FechaEnvio.Value.Date;
            if (!string.IsNullOrWhiteSpace(envio.HoraEnvio) &&
                DateTime.TryParse(envio.HoraEnvio.Trim(), out var parsedTime))
            {
                fechaPostulacion = fechaPostulacion.Add(parsedTime.TimeOfDay);
            }
            var horasTranscurridas = (DateTime.Now - fechaPostulacion).TotalHours;
            if (horasTranscurridas < minHours)
            {
                var fechaHabilitada = fechaPostulacion.AddHours(minHours);
                return $"No se puede registrar la colocación antes de {minHours:0.##} horas desde la postulación (han transcurrido {Math.Max(0, Math.Floor(horasTranscurridas))} h; disponible a partir del {fechaHabilitada:dd/MM/yyyy HH:mm}).";
            }
            return null;
        }

        [HttpPost("colocaciones")]
        public async Task<IActionResult> RegisterPlacement([FromBody] RegisterPlacementRequest request)
        {
            var envio = await _context.EnvioSeguimientos.FirstOrDefaultAsync(e => e.CveEnvio == request.EnvioId);
            if (envio == null)
            {
                return NotFound(new { error = "Envio/Postulación no encontrado." });
            }

            var minHours = await GetHorasMinimasColocacionAsync(_context);
            var error72h = ValidateMin72HoursColocacion(envio, minHours);
            if (error72h != null)
            {
                return BadRequest(new { error = error72h });
            }

            envio.Colocado = "S";
            envio.FechaCol = DateTime.Today;
            envio.HoraCol = DateTime.Now.ToString("hh:mm tt");
            envio.Status = 4; // Colocado

            var colocacion = new ColocacionDetalle
            {
                IdEnvio = request.EnvioId,
                FechaColocacion = DateTime.Today,
                IdPuesto = request.PuestoId,
                SalarioReal = request.SalarioReal,
                Observaciones = request.Observaciones
            };

            _context.ColocacionesDetalle.Add(colocacion);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Colocación registrada con éxito.", colocacionId = colocacion.Id });
        }

        [HttpPost("colocaciones/seguimiento")]
        public async Task<IActionResult> RegisterFollowUp([FromBody] RegisterFollowUpRequest request)
        {
            var colocacion = await _context.ColocacionesDetalle.FirstOrDefaultAsync(c => c.Id == request.ColocacionId);
            if (colocacion == null)
            {
                return NotFound(new { error = "Colocación no encontrada." });
            }

            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int userId = !string.IsNullOrEmpty(userIdClaim) ? int.Parse(userIdClaim) : 1;

            var seguimiento = new SeguimientoPostColocacion
            {
                IdColocacion = request.ColocacionId,
                FechaSeguimiento = DateTime.Today,
                EstatusLaboral = request.EstatusLaboral,
                Comentarios = request.Comentarios,
                IdConsejero = userId
            };

            _context.SeguimientosPostColocacion.Add(seguimiento);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Seguimiento post-colocación registrado con éxito.", seguimientoId = seguimiento.Id });
        }

        [HttpGet("colocaciones")]
        public async Task<IActionResult> GetColocaciones()
        {
            var colocaciones = await _context.ColocacionesDetalle
                .Include(c => c.EnvioSeguimiento)
                    .ThenInclude(e => e!.Solicitante)
                .Include(c => c.EnvioSeguimiento)
                    .ThenInclude(e => e!.Vacante)
                .ToListAsync();

            var result = colocaciones.Select(c => new
            {
                id = c.Id,
                envioId = c.IdEnvio,
                fechaColocacion = c.FechaColocacion.ToString("yyyy-MM-dd"),
                salarioReal = c.SalarioReal,
                observaciones = c.Observaciones,
                buscador = c.EnvioSeguimiento?.Solicitante != null ? new
                {
                    nombre = c.EnvioSeguimiento.Solicitante.Nombre ?? "",
                    paterno = c.EnvioSeguimiento.Solicitante.Paterno ?? "",
                    materno = c.EnvioSeguimiento.Solicitante.Materno ?? "",
                    curp = c.EnvioSeguimiento.Solicitante.Curp ?? ""
                } : null,
                vacante = c.EnvioSeguimiento?.Vacante != null ? new
                {
                    noVacante = c.EnvioSeguimiento.Vacante.NoVacante ?? "",
                    puestoOfrecido = c.EnvioSeguimiento.Vacante.PuestoOfrecido ?? ""
                } : null
            });

            return Ok(result);
        }

        [HttpGet("buscadores")]
        public async Task<IActionResult> GetBuscadores([FromQuery] string query)
        {
            if (string.IsNullOrWhiteSpace(query))
            {
                return Ok(new List<object>());
            }

            var q = query.Trim();
            if (q.Length < 2)
            {
                return Ok(new List<object>());
            }

            // Intento 1: Stored Procedure oficial dbo.sp_BuscarBuscadores (Regla de Proyecto AGENTS.md)
            try
            {
                using var conn = new SqlConnection(_context.Database.GetDbConnection().ConnectionString);
                var spResult = (await conn.QueryAsync<dynamic>(
                    "EXEC dbo.sp_BuscarBuscadores @Query = @Query, @Top = @Top",
                    new { Query = q, Top = 25 }
                )).ToList();

                if (spResult != null && spResult.Count > 0)
                {
                    return Ok(spResult);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Consejeros] sp_BuscarBuscadores fallback: {ex.Message}");
            }

            // Fallback inteligente: Búsqueda multi-token / nombre completo desglosado
            bool isNumeric = int.TryParse(q, out int searchId);
            var tokens = q.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

            var queryable = _context.Solicitantes.AsNoTracking();

            if (isNumeric)
            {
                queryable = queryable.Where(s => s.CveSolicitante == searchId || s.Folio == q);
            }
            else
            {
                // Cada palabra clave de la búsqueda debe coincidir en alguno de los campos del candidato
                foreach (var token in tokens)
                {
                    var t = token.ToLower();
                    queryable = queryable.Where(s =>
                        (s.Nombre != null && s.Nombre.ToLower().Contains(t)) ||
                        (s.Paterno != null && s.Paterno.ToLower().Contains(t)) ||
                        (s.Materno != null && s.Materno.ToLower().Contains(t)) ||
                        (s.Curp != null && s.Curp.ToLower().Contains(t)) ||
                        (s.Folio != null && s.Folio.ToLower().Contains(t)));
                }
            }

            var list = await queryable
                .OrderByDescending(s => s.CveSolicitante)
                .Take(25)
                .Select(s => new
                {
                    id = s.CveSolicitante,
                    cveSolicitante = s.CveSolicitante,
                    nombre = s.Nombre ?? "",
                    paterno = s.Paterno ?? "",
                    materno = s.Materno ?? "",
                    curp = s.Curp ?? "",
                    folio = !string.IsNullOrEmpty(s.Folio) ? s.Folio : s.CveSolicitante.ToString(),
                    email = s.Email ?? "",
                    telefono = s.Telefono ?? "",
                    estatus = s.Estatus ?? "A",
                    publicarBUE = s.PublicarBUE
                })
                .ToListAsync();

            return Ok(list);
        }

        [HttpGet("empresas")]
        public async Task<IActionResult> GetEmpresas([FromQuery] string query)
        {
            if (string.IsNullOrEmpty(query))
            {
                return Ok(new List<object>());
            }

            var buetEmpIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var buetEmpRfcs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            try
            {
                var ids = await _context.Database
                    .SqlQueryRaw<string>("SELECT DISTINCT CAST(IdBue AS VARCHAR(50)) AS Value FROM Bue_Empresas_Pendientes WHERE Estatus = 'Incorporado' AND IdBue > 0")
                    .ToListAsync();
                foreach (var bId in ids) if (!string.IsNullOrWhiteSpace(bId)) buetEmpIds.Add(bId.Trim());

                var rfcs = await _context.Database
                    .SqlQueryRaw<string>("SELECT DISTINCT LTRIM(RTRIM(RFC)) AS Value FROM Bue_Empresas_Pendientes WHERE Estatus = 'Incorporado' AND RFC IS NOT NULL AND LTRIM(RTRIM(RFC)) <> ''")
                    .ToListAsync();
                foreach (var r in rfcs) if (!string.IsNullOrWhiteSpace(r)) buetEmpRfcs.Add(r.Trim());
            }
            catch { }

            var q = query.Trim().ToLower();
            var rawList = await _context.Empresas
                .Where(e => (e.Nombre != null && e.Nombre.ToLower().Contains(q)) ||
                            (e.RFC != null && e.RFC.ToLower().Contains(q)) ||
                            (e.NoEmpresa != null && e.NoEmpresa.ToLower() == q) ||
                            (e.FolioSIISNE != null && e.FolioSIISNE.ToLower() == q))
                .Take(10)
                .Select(e => new
                {
                    id = e.CveEmpresa,
                    nombre = e.Nombre ?? "",
                    razonSocial = e.Nombre ?? "",
                    rfc = e.RFC ?? "",
                    noEmpresa = e.NoEmpresa ?? "",
                    folioSIISNE = e.FolioSIISNE ?? "",
                    email = e.Email ?? "",
                    telefono = e.Telefono ?? "",
                    direccion = e.Direccion ?? "",
                    codigoPostal = e.CodigoPostal ?? "",
                    cveEstados = e.CveEstados,
                    cveMunicipios = e.CveMunicipios,
                    cveLocalidad = e.CveLocalidad,
                    psServicio = e.PSServicio ?? "",
                    puestoPSS = e.PuestoPSS ?? "",
                    entrevistador = e.Entrevistador ?? "",
                    puestoEntr = e.PuestoEntr ?? "",
                    horarioEntr = e.HorarioEntr ?? "",
                    diaEntr = e.DiaEntr ?? ""
                })
                .ToListAsync();

            var list = rawList.Select(e => new
            {
                e.id,
                e.nombre,
                e.razonSocial,
                e.rfc,
                e.noEmpresa,
                e.folioSIISNE,
                e.email,
                e.telefono,
                e.direccion,
                e.codigoPostal,
                e.cveEstados,
                e.cveMunicipios,
                e.cveLocalidad,
                e.psServicio,
                e.puestoPSS,
                e.entrevistador,
                e.puestoEntr,
                e.horarioEntr,
                e.diaEntr,
                origenBuet = (!string.IsNullOrWhiteSpace(e.folioSIISNE) && buetEmpIds.Contains(e.folioSIISNE.Trim()))
                          || (!string.IsNullOrWhiteSpace(e.rfc) && buetEmpRfcs.Contains(e.rfc.Trim()))
            }).ToList();

            return Ok(list);
        }

        [HttpPost("citas")]
        public async Task<IActionResult> CreateCita([FromBody] CreateCitaRequest request)
        {
            try
            {
                // Validación contra duplicados / doble clic concurrente:
                var existeCitaDuplicada = await _context.AtencionesSolicitante
                    .AnyAsync(a => a.CveSolicitante == request.BuscadorId 
                                && a.Fecha.HasValue && a.Fecha.Value.Date == request.Fecha.Date 
                                && a.CveHorario == request.CveHorario 
                                && a.CveEstatusCita == 1);
                if (existeCitaDuplicada)
                {
                    return BadRequest(new { error = "El solicitante ya tiene una cita activa registrada para esta misma fecha y horario." });
                }
                var pCveSolicitante = new Microsoft.Data.SqlClient.SqlParameter("@CveSolicitante", request.BuscadorId);
                var pCveHorario = new Microsoft.Data.SqlClient.SqlParameter("@CveHorario", request.CveHorario);
                var pFecha = new Microsoft.Data.SqlClient.SqlParameter("@Fecha", request.Fecha);
                var pCveOrigenAtencion = new Microsoft.Data.SqlClient.SqlParameter("@CveOrigenAtencion", request.CveOrigen);
                var pCveEstatusCita = new Microsoft.Data.SqlClient.SqlParameter("@CveEstatusCita", request.CveEstatus);
                var pCveUnOperativa = new Microsoft.Data.SqlClient.SqlParameter("@CveUnOperativa", request.CveUnOperativa);
                
                object cveUserValue = DBNull.Value;
                if (request.CveUserConsejero.HasValue && request.CveUserConsejero.Value > 0)
                {
                    cveUserValue = request.CveUserConsejero.Value;
                }
                var pCveUser = new Microsoft.Data.SqlClient.SqlParameter("@CveUser", cveUserValue);
                
                var pCveTipoCita = new Microsoft.Data.SqlClient.SqlParameter("@CveTipoCita", request.CveTipoCita);
                var pChkEvento = new Microsoft.Data.SqlClient.SqlParameter("@ChkEvento", request.ChkEvento);
                
                object cveEventoValue = DBNull.Value;
                if (request.CveEvento.HasValue && request.CveEvento.Value > 0)
                {
                    cveEventoValue = request.CveEvento.Value;
                }
                var pCveEvento = new Microsoft.Data.SqlClient.SqlParameter("@CveEvento", cveEventoValue);
                
                object obsValue = DBNull.Value;
                if (!string.IsNullOrEmpty(request.Observaciones))
                {
                    obsValue = request.Observaciones;
                }
                var pObservaciones = new Microsoft.Data.SqlClient.SqlParameter("@Observaciones", obsValue);
                
                var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
                object cveUserCanalizoValue = DBNull.Value;
                if (!string.IsNullOrEmpty(userIdStr)) cveUserCanalizoValue = userIdStr;
                var pCveUserCanalizo = new Microsoft.Data.SqlClient.SqlParameter("@CveUserCanalizo", cveUserCanalizoValue);
                
                var pCveAtencion = new Microsoft.Data.SqlClient.SqlParameter("@CveAtencion", System.Data.SqlDbType.Int)
                {
                    Direction = System.Data.ParameterDirection.Output
                };

                await _context.Database.ExecuteSqlRawAsync(
                    "EXEC sp_CrearCita @CveSolicitante, @CveHorario, @Fecha, @CveOrigenAtencion, @CveEstatusCita, @CveUnOperativa, @CveUser, @CveTipoCita, @ChkEvento, @CveEvento, @Observaciones, @CveUserCanalizo, @CveAtencion OUTPUT",
                    pCveSolicitante, pCveHorario, pFecha, pCveOrigenAtencion, pCveEstatusCita, pCveUnOperativa, pCveUser, pCveTipoCita, pChkEvento, pCveEvento, pObservaciones, pCveUserCanalizo, pCveAtencion
                );

                int nuevaCitaId = (int)pCveAtencion.Value;

                // Corregir autor de observación inicial para que sea quien canalizó/agendó (userIdStr), no el consejero asignado a atender
                if (!string.IsNullOrEmpty(userIdStr) && int.TryParse(userIdStr, out int canalizoId))
                {
                    var obsInicial = await _context.SolicitantesObservacion
                        .FirstOrDefaultAsync(o => o.CveAtencion == nuevaCitaId && o.CveSolicitante == request.BuscadorId);
                    if (obsInicial != null && obsInicial.CveUser != canalizoId)
                    {
                        obsInicial.CveUser = canalizoId;
                        await _context.SaveChangesAsync();
                    }
                }

                if (request.CveUserConsejero.HasValue && request.CveUserConsejero.Value > 0)
                {
                    var userConsejero = await _context.Users.FindAsync(request.CveUserConsejero.Value);
                    if (userConsejero != null && !string.IsNullOrWhiteSpace(userConsejero.UserName))
                    {
                        var createdCita = await _context.AtencionesSolicitante.FindAsync(nuevaCitaId);
                        if (createdCita != null)
                        {
                            createdCita.Consejera = userConsejero.UserName.Trim();
                            await _context.SaveChangesAsync();
                        }
                    }
                }

                return Ok(new { message = "Cita programada con éxito.", citaId = nuevaCitaId });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Ocurrió un error al crear la cita.", detail = ex.Message });
            }
        }

        [HttpGet("catalogos/centros")]
        public async Task<IActionResult> GetCentros()
        {
            var centros = await _context.CatUnOperativas
                .Select(c => new { id = c.CveUnOperativa, nombre = c.Nombre })
                .ToListAsync();
            return Ok(centros);
        }

        [HttpGet("catalogos/programas")]
        public async Task<IActionResult> GetProgramas()
        {
            var programas = await _context.CatProgramas
                .Select(p => new { id = p.CvePrograma, descripcion = p.Descripcion })
                .ToListAsync();
            return Ok(programas);
        }

        [HttpGet("catalogos/eventos")]
        public async Task<IActionResult> GetEventos([FromQuery] int? cveUnOperativa, [FromQuery] int? cvePrograma)
        {
            int unOperativa = cveUnOperativa ?? 0;
            int programa = cvePrograma ?? 0;

            var list = new List<object>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "SP_ConsultaEventosUnidad";
                command.CommandType = CommandType.StoredProcedure;

                var p1 = command.CreateParameter();
                p1.ParameterName = "@CveUnOperativa";
                p1.Value = unOperativa;
                command.Parameters.Add(p1);

                var p2 = command.CreateParameter();
                p2.ParameterName = "@CvePrograma";
                p2.Value = programa;
                command.Parameters.Add(p2);

                if (command.Connection.State != ConnectionState.Open)
                {
                    await command.Connection.OpenAsync();
                }

                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        list.Add(new
                        {
                            id = reader.GetInt32(0),
                            descripcion = reader.IsDBNull(1) ? "" : reader.GetString(1)
                        });
                    }
                }
            }
            return Ok(list);
        }

        [HttpGet("catalogos/origenes")]
        public async Task<IActionResult> GetOrigenes()
        {
            var origenes = await _context.CatOrigenesCitas
                .Select(o => new { id = o.CveOrigenCita, descripcion = o.Descripcion })
                .ToListAsync();
            return Ok(origenes);
        }

        [HttpGet("catalogos/estatus")]
        public async Task<IActionResult> GetEstatus()
        {
            var estatus = await _context.CatEstatusCitas
                .Select(e => new { id = e.CveEstatusCita, descripcion = e.Descripcion })
                .ToListAsync();
            return Ok(estatus);
        }

        [HttpGet("buscadores/{id}/recommended")]
        public async Task<IActionResult> GetRecommendedJobsForSeeker(int id)
        {
            try
            {
                var seeker = await _context.Solicitantes
                    .FirstOrDefaultAsync(s => s.CveSolicitante == id);

                if (seeker == null)
                {
                    return NotFound(new { error = "Buscador no encontrado." });
                }

                // Obtener solicitud activa del candidato para evaluar puesto solicitado y ocupación real
                var activeSolicitud = await _context.Solicitudes
                    .Where(sol => sol.CveSolicitante == id && sol.Estatus == 1)
                    .OrderByDescending(sol => sol.FechaSolicitud)
                    .ThenByDescending(sol => sol.CveSolicitud)
                    .FirstOrDefaultAsync();

                // Obtener coordenadas reales del candidato
                string seekerMunName = "";
                if (seeker.CveMunicipio.HasValue)
                {
                    float seekerMunKey = (float)seeker.CveMunicipio.Value;
                    var smun = await _context.CatMunicipios.FirstOrDefaultAsync(m => m.CveMunicipios == seekerMunKey);
                    if (smun != null && !string.IsNullOrEmpty(smun.Nombre))
                    {
                        seekerMunName = smun.Nombre;
                    }
                }
                var seekerCoords = GeoLocationService.GetCoordinates((int?)seeker.CveMunicipio, seekerMunName);

                var today = DateTime.Today;
                var activeVacancies = await _context.Vacantes
                    .Include(v => v.Empresa)
                    .Where(v => v.Estatus == 1 && (v.Vigencia == null || v.Vigencia >= today))
                    .OrderByDescending(v => v.CveVacante)
                    .Take(50)
                    .ToListAsync();

                var diccionarioOcupaciones = await _context.DiccionarioOcupacion
                    .ToDictionaryAsync(d => d.CveOcupacion, d => $"{d.PuestosInclusivos} {d.DenominacionesNeutras}".Trim());

                var allEscolaridades = await _context.CatEscolaridades
                    .ToDictionaryAsync(e => (int)e.CveEscolaridad, e => e.Descripcion ?? "");

                var resultList = new List<object>();
                foreach (var vac in activeVacancies)
                {
                    string? inclusiveTerms = null;
                    if (vac.CveOcupacion.HasValue && diccionarioOcupaciones.TryGetValue(vac.CveOcupacion.Value, out var terms))
                    {
                        inclusiveTerms = terms;
                    }

                    var matchScore = EmpresasController.CalculateMatchScore(vac, seeker, inclusiveTerms, activeSolicitud);
                    var (effectiveMunId, munName) = await ResolveVacanteMunicipioAsync(vac);

                    // Coordenadas reales precisas de la vacante con micro-offset para evitar traslape
                    var vacCoords = GeoLocationService.GetCoordinates(effectiveMunId, munName, vac.CveVacante);
                    double distanciaKm = GeoLocationService.CalculateDistanceKm(
                        seekerCoords.Lat, seekerCoords.Lng,
                        vacCoords.Lat, vacCoords.Lng
                    );

                    resultList.Add(new
                    {
                        match = new
                        {
                            scorePuesto = matchScore.ScorePuesto,
                            scoreOcupacion = matchScore.ScoreOcupacion,
                            scoreExperiencia = matchScore.ScoreExperiencia,
                            scoreActividades = matchScore.ScoreActividades,
                            scoreCompetencias = matchScore.ScoreCompetencias,
                            scoreEscolaridad = matchScore.ScoreEscolaridad,
                            scoreTotal = matchScore.ScoreTotal
                        },
                        vacante = new
                        {
                            id = vac.CveVacante,
                            cveVacante = vac.CveVacante,
                            noVacante = vac.NoVacante ?? $"VAC-{vac.CveVacante}",
                            puestoOfrecido = vac.PuestoOfrecido,
                            cveUnOperativa = vac.CveUnOpertiva,
                            salario = vac.Salario ?? 0,
                            noPlazas = vac.NoPlazas ?? 1,
                            isPremium = (vac.Salario >= 15000 || matchScore.ScoreTotal >= 85),
                            distanciaKm = distanciaKm,
                            lat = vacCoords.Lat,
                            lng = vacCoords.Lng,
                            vigencia = vac.Vigencia,
                            estatus = vac.Estatus,
                            isVencida = (vac.Vigencia.HasValue && vac.Vigencia.Value.Date < today) || vac.Estatus == 4,
                            escolaridad = new
                            {
                                cveEscolaridad = vac.CveEscolaridadMin,
                                descripcion = GetEscolaridadNombre(vac.CveEscolaridadMin, allEscolaridades)
                            },
                            cveEscolaridadMin = vac.CveEscolaridadMin,
                            cveEscolaridadMax = vac.CveEscolaridadMax,
                            edadMinima = vac.Edad1,
                            edadMaxima = vac.Edad2,
                            edad1 = vac.Edad1,
                            edad2 = vac.Edad2,
                            descripcion = vac.ResumenOferta ?? vac.PuestoOfrecido,
                            empresa = new
                            {
                                nombre = vac.Empresa?.Nombre ?? "Empresa Registrada"
                            },
                            municipio = new
                            {
                                nombre = munName
                            }
                        }
                    });
                }
                return Ok(resultList.OrderByDescending(r => ((dynamic)r).match.scoreTotal).ToList());
            }
            catch (Exception)
            {
                return Ok(new List<object>());
            }
        }

        private async Task<(int? MunicipioId, string MunicipioNombre)> ResolveVacanteMunicipioAsync(
            Vacante vac,
            IReadOnlyDictionary<float, string>? municipiosDict = null)
        {
            int? vacMunId = vac.CveMunicipio.HasValue && vac.CveMunicipio.Value > 0
                ? vac.CveMunicipio.Value
                : null;
            int? empMunId = vac.Empresa?.CveMunicipios.HasValue == true && vac.Empresa.CveMunicipios.Value > 0
                ? Convert.ToInt32(vac.Empresa.CveMunicipios.Value)
                : null;

            foreach (var candidateId in new[] { vacMunId, empMunId })
            {
                if (!candidateId.HasValue) continue;
                float key = candidateId.Value;

                if (municipiosDict != null)
                {
                    if (municipiosDict.TryGetValue(key, out var dictName) && !string.IsNullOrWhiteSpace(dictName))
                    {
                        return (candidateId.Value, dictName);
                    }
                }
                else
                {
                    var mun = await _context.CatMunicipios.FirstOrDefaultAsync(m => m.CveMunicipios == key);
                    if (mun != null && !string.IsNullOrWhiteSpace(mun.Nombre))
                    {
                        return (candidateId.Value, mun.Nombre);
                    }
                }
            }

            return (vacMunId ?? empMunId, "Tuxtla Gutiérrez");
        }

        [HttpGet("buscadores/{id}/match-vacante/{folio}")]
        public async Task<IActionResult> GetSpecificJobMatchForSeeker(int id, string folio)
        {
            try
            {
                var seeker = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == id);
                if (seeker == null) return NotFound(new { error = "Buscador no encontrado." });

                var activeSolicitud = await _context.Solicitudes
                    .Where(sol => sol.CveSolicitante == id && sol.Estatus == 1)
                    .OrderByDescending(sol => sol.FechaSolicitud)
                    .ThenByDescending(sol => sol.CveSolicitud)
                    .FirstOrDefaultAsync();

                // Find vacancy by Folio (NoVacante) or by ID if it's a number
                string numericPart = folio.StartsWith("VAC-", StringComparison.OrdinalIgnoreCase) ? folio.Substring(4) : folio;
                int.TryParse(numericPart, out int folioAsInt);
                
                var vac = await _context.Vacantes
                    .Include(v => v.Empresa)
                    .FirstOrDefaultAsync(v => (v.NoVacante != null && v.NoVacante.Trim() == folio) || v.CveVacante == folioAsInt);

                if (vac == null) return NotFound(new { error = "Vacante no encontrada con el folio proporcionado." });

                var diccionarioOcupaciones = await _context.DiccionarioOcupacion
                    .ToDictionaryAsync(d => d.CveOcupacion, d => $"{d.PuestosInclusivos} {d.DenominacionesNeutras}".Trim());

                var allEscolaridades = await _context.CatEscolaridades
                    .ToDictionaryAsync(e => (int)e.CveEscolaridad, e => e.Descripcion ?? "");

                string? inclusiveTerms = null;
                if (vac.CveOcupacion.HasValue && diccionarioOcupaciones.TryGetValue(vac.CveOcupacion.Value, out var terms))
                {
                    inclusiveTerms = terms;
                }

                var matchScore = EmpresasController.CalculateMatchScore(vac, seeker, inclusiveTerms, activeSolicitud);
                var (effectiveMunId, munName) = await ResolveVacanteMunicipioAsync(vac);

                string seekerMunName = "";
                if (seeker.CveMunicipio.HasValue)
                {
                    float seekerMunKey = (float)seeker.CveMunicipio.Value;
                    var smun = await _context.CatMunicipios.FirstOrDefaultAsync(m => m.CveMunicipios == seekerMunKey);
                    if (smun != null && !string.IsNullOrEmpty(smun.Nombre))
                    {
                        seekerMunName = smun.Nombre;
                    }
                }
                var seekerCoords = GeoLocationService.GetCoordinates((int?)seeker.CveMunicipio, seekerMunName);
                var vacCoords = GeoLocationService.GetCoordinates(effectiveMunId, munName, vac.CveVacante);
                double distanciaKm = GeoLocationService.CalculateDistanceKm(
                    seekerCoords.Lat, seekerCoords.Lng,
                    vacCoords.Lat, vacCoords.Lng
                );

                var result = new
                {
                    match = new
                    {
                        scorePuesto = matchScore.ScorePuesto,
                        scoreOcupacion = matchScore.ScoreOcupacion,
                        scoreExperiencia = matchScore.ScoreExperiencia,
                        scoreActividades = matchScore.ScoreActividades,
                        scoreCompetencias = matchScore.ScoreCompetencias,
                        scoreEscolaridad = matchScore.ScoreEscolaridad,
                        scoreTotal = matchScore.ScoreTotal
                    },
                    vacante = new
                    {
                        id = vac.CveVacante,
                        cveVacante = vac.CveVacante,
                        noVacante = vac.NoVacante ?? $"VAC-{vac.CveVacante}",
                        puestoOfrecido = vac.PuestoOfrecido,
                        cveUnOperativa = vac.CveUnOpertiva,
                        salario = vac.Salario ?? 0,
                        noPlazas = vac.NoPlazas ?? 1,
                        isPremium = (vac.Salario >= 15000 || matchScore.ScoreTotal >= 85),
                        distanciaKm = distanciaKm,
                        lat = vacCoords.Lat,
                        lng = vacCoords.Lng,
                        vigencia = vac.Vigencia,
                        estatus = vac.Estatus,
                        isVencida = (vac.Vigencia.HasValue && vac.Vigencia.Value.Date < DateTime.Today) || vac.Estatus == 4,
                        escolaridad = new
                        {
                            cveEscolaridad = vac.CveEscolaridadMin,
                            descripcion = GetEscolaridadNombre(vac.CveEscolaridadMin, allEscolaridades)
                        },
                        cveEscolaridadMin = vac.CveEscolaridadMin,
                        cveEscolaridadMax = vac.CveEscolaridadMax,
                        edadMinima = vac.Edad1,
                        edadMaxima = vac.Edad2,
                        edad1 = vac.Edad1,
                        edad2 = vac.Edad2,
                        descripcion = vac.ResumenOferta ?? vac.PuestoOfrecido,
                        empresa = new
                        {
                            nombre = vac.Empresa?.Nombre ?? "Empresa Registrada"
                        },
                        municipio = new
                        {
                            nombre = munName
                        }
                    }
                };
                
                return Ok(result);
            }
            catch (Exception)
            {
                return StatusCode(500, new { error = "Ocurrió un error calculando el match." });
            }
        }

        [HttpGet("buscadores/{id}/buscar-vacantes-match")]
        public async Task<IActionResult> BuscarVacantesMatch(int id, [FromQuery] string? q)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(q))
                {
                    return Ok(new List<object>());
                }

                q = q.Trim();

                var seeker = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == id);
                if (seeker == null) return NotFound(new { error = "Buscador no encontrado." });

                var activeSolicitud = await _context.Solicitudes
                    .Where(sol => sol.CveSolicitante == id && sol.Estatus == 1)
                    .OrderByDescending(sol => sol.FechaSolicitud)
                    .ThenByDescending(sol => sol.CveSolicitud)
                    .FirstOrDefaultAsync();

                string seekerMunName = "";
                if (seeker.CveMunicipio.HasValue)
                {
                    float seekerMunKey = (float)seeker.CveMunicipio.Value;
                    var smun = await _context.CatMunicipios.FirstOrDefaultAsync(m => m.CveMunicipios == seekerMunKey);
                    if (smun != null && !string.IsNullOrEmpty(smun.Nombre))
                    {
                        seekerMunName = smun.Nombre;
                    }
                }
                var seekerCoords = GeoLocationService.GetCoordinates((int?)seeker.CveMunicipio, seekerMunName);

                // Parse potential folio / numeric ID
                string cleanQ = q.StartsWith("VAC-", StringComparison.OrdinalIgnoreCase) ? q.Substring(4).Trim() : q;
                int.TryParse(cleanQ, out int folioAsInt);

                List<Vacante> matchingVacancies = new List<Vacante>();

                // Intento 1: Stored Procedure oficial dbo.sp_BuscarVacantesParaMatch (Regla de Proyecto AGENTS.md)
                try
                {
                    var conn = _context.Database.GetDbConnection();
                    if (conn.State != System.Data.ConnectionState.Open)
                    {
                        await _context.Database.OpenConnectionAsync();
                    }
                    var spRows = (await conn.QueryAsync<dynamic>(
                        "EXEC dbo.sp_BuscarVacantesParaMatch @Query = @Query",
                        new { Query = q }
                    )).ToList();

                    if (spRows != null && spRows.Count > 0)
                    {
                        var ids = spRows.Select(r => (int)r.CveVacante).Distinct().ToList();
                        var dbVacancies = await _context.Vacantes
                            .Include(v => v.Empresa)
                            .Where(v => ids.Contains(v.CveVacante))
                            .ToListAsync();

                        matchingVacancies = ids
                            .Select(i => dbVacancies.FirstOrDefault(v => v.CveVacante == i))
                            .Where(v => v != null)
                            .ToList()!;
                    }
                }
                catch
                {
                    // Fallback a consulta directa si el SP no está desplegado en base de datos
                }

                // Fallback directo si el SP no está disponible o no devolvió registros
                if (matchingVacancies.Count == 0)
                {
                    var today = DateTime.Today;
                    var query = _context.Vacantes
                        .Include(v => v.Empresa)
                        .AsQueryable();

                    if (folioAsInt > 0)
                    {
                        // Si busca por folio numérico directo, permitir encontrarla aunque esté vencida
                        query = query.Where(v => v.CveVacante == folioAsInt 
                                              || (v.NoVacante != null && v.NoVacante.Contains(q))
                                              || ((v.Estatus == 1 && (v.Vigencia == null || v.Vigencia >= today))
                                                  && ((v.PuestoOfrecido != null && v.PuestoOfrecido.Contains(q))
                                                  || (v.Empresa != null && v.Empresa.Nombre != null && v.Empresa.Nombre.Contains(q)))));
                    }
                    else
                    {
                        // Búsqueda por texto (puesto o empresa): sólo vigentes y activas
                        query = query.Where(v => (v.Estatus == 1 && (v.Vigencia == null || v.Vigencia >= today))
                                              && ((v.NoVacante != null && v.NoVacante.Contains(q))
                                              || (v.PuestoOfrecido != null && v.PuestoOfrecido.Contains(q))
                                              || (v.Empresa != null && v.Empresa.Nombre != null && v.Empresa.Nombre.Contains(q))));
                    }

                    matchingVacancies = await query
                        .OrderByDescending(v => v.CveVacante)
                        .Take(50)
                        .ToListAsync();
                }

                var diccionarioList = await _context.DiccionarioOcupacion.ToListAsync();
                var diccionarioOcupaciones = diccionarioList
                    .GroupBy(d => d.CveOcupacion)
                    .ToDictionary(g => g.Key, g => $"{g.First().PuestosInclusivos} {g.First().DenominacionesNeutras}".Trim());

                var allMunicipiosList = await _context.CatMunicipios
                    .Where(m => m.Nombre != null)
                    .ToListAsync();
                var allMunicipios = allMunicipiosList
                    .GroupBy(m => m.CveMunicipios)
                    .ToDictionary(g => g.Key, g => g.First().Nombre ?? "");

                var allEscolaridadesList = await _context.CatEscolaridades.ToListAsync();
                var allEscolaridades = allEscolaridadesList
                    .GroupBy(e => e.CveEscolaridad)
                    .ToDictionary(g => (int)g.Key, g => g.First().Descripcion ?? "");

                var evaluatedList = new List<(decimal ScoreTotal, object Item)>();
                foreach (var vac in matchingVacancies)
                {
                    string? inclusiveTerms = null;
                    if (vac.CveOcupacion.HasValue && diccionarioOcupaciones.TryGetValue(vac.CveOcupacion.Value, out var terms))
                    {
                        inclusiveTerms = terms;
                    }

                    var matchScore = EmpresasController.CalculateMatchScore(vac, seeker, inclusiveTerms, activeSolicitud);

                    var (effectiveMunId, munName) = await ResolveVacanteMunicipioAsync(vac, allMunicipios);

                    var vacCoords = GeoLocationService.GetCoordinates(effectiveMunId, munName, vac.CveVacante);
                    double distanciaKm = GeoLocationService.CalculateDistanceKm(
                        seekerCoords.Lat, seekerCoords.Lng,
                        vacCoords.Lat, vacCoords.Lng
                    );

                    evaluatedList.Add((
                        matchScore.ScoreTotal,
                        new
                        {
                            match = new
                            {
                                scorePuesto = matchScore.ScorePuesto,
                                scoreOcupacion = matchScore.ScoreOcupacion,
                                scoreExperiencia = matchScore.ScoreExperiencia,
                                scoreActividades = matchScore.ScoreActividades,
                                scoreCompetencias = matchScore.ScoreCompetencias,
                                scoreEscolaridad = matchScore.ScoreEscolaridad,
                                scoreTotal = matchScore.ScoreTotal
                            },
                            vacante = new
                            {
                                id = vac.CveVacante,
                                cveVacante = vac.CveVacante,
                                noVacante = vac.NoVacante ?? $"VAC-{vac.CveVacante}",
                                puestoOfrecido = vac.PuestoOfrecido,
                                cveUnOperativa = vac.CveUnOpertiva,
                                salario = vac.Salario ?? 0,
                                noPlazas = vac.NoPlazas ?? 1,
                                isPremium = (vac.Salario >= 15000 || matchScore.ScoreTotal >= 85),
                                distanciaKm = distanciaKm,
                                lat = vacCoords.Lat,
                                lng = vacCoords.Lng,
                                vigencia = vac.Vigencia,
                                estatus = vac.Estatus,
                                isVencida = (vac.Vigencia.HasValue && vac.Vigencia.Value.Date < DateTime.Today) || vac.Estatus == 4,
                                escolaridad = new
                                {
                                    cveEscolaridad = vac.CveEscolaridadMin,
                                    descripcion = GetEscolaridadNombre(vac.CveEscolaridadMin, allEscolaridades)
                                },
                                cveEscolaridadMin = vac.CveEscolaridadMin,
                                cveEscolaridadMax = vac.CveEscolaridadMax,
                                edadMinima = vac.Edad1,
                                edadMaxima = vac.Edad2,
                                edad1 = vac.Edad1,
                                edad2 = vac.Edad2,
                                descripcion = vac.ResumenOferta ?? vac.PuestoOfrecido,
                                empresa = new
                                {
                                    nombre = vac.Empresa?.Nombre ?? "Empresa Registrada"
                                },
                                municipio = new
                                {
                                    nombre = munName
                                }
                            }
                        }
                    ));
                }

                return Ok(evaluatedList.OrderByDescending(r => r.ScoreTotal).Select(r => r.Item).ToList());
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Consejeros] BuscarVacantesMatch error: {ex}");
                return StatusCode(500, new { error = "Ocurrió un error buscando vacantes para match.", details = ex.Message });
            }
        }

        [HttpGet("buscadores/{id}/postulaciones")]
        public async Task<IActionResult> GetPostulacionesForSeeker(int id)
        {
            var seeker = await _context.Solicitantes
                .FirstOrDefaultAsync(s => s.CveSolicitante == id);

            if (seeker == null)
            {
                return NotFound(new { error = "Buscador no encontrado." });
            }

            var result = new List<object>();
            var observacionesData = new List<dynamic>();

            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "sp_Seguimiento_GetObservacionesPostulaciones";
                command.CommandType = System.Data.CommandType.StoredProcedure;
                var param = command.CreateParameter();
                param.ParameterName = "@CveSolicitante";
                param.Value = id;
                command.Parameters.Add(param);

                await _context.Database.OpenConnectionAsync();
                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        observacionesData.Add(new {
                            CveObservacion = reader.GetInt32(0),
                            Fecha = reader.IsDBNull(1) ? "" : reader.GetString(1),
                            Observacion = reader.IsDBNull(2) ? "" : reader.GetString(2),
                            CveAtencion = reader.IsDBNull(3) ? (int?)null : reader.GetInt32(3)
                        });
                    }
                }

                command.CommandText = "sp_Seguimiento_GetPostulacionesBuscador";
                command.Parameters.Clear();
                var param2 = command.CreateParameter();
                param2.ParameterName = "@CveSolicitante";
                param2.Value = id;
                command.Parameters.Add(param2);

                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        var cveAtencion = reader.IsDBNull(8) ? (int?)null : reader.GetInt32(8);
                        var cveEnvio = reader.GetInt32(0);

                        var appObs = observacionesData
                            .Where(o => o.CveAtencion == cveAtencion)
                            .Select(o => new {
                                id = o.CveObservacion,
                                fecha = o.Fecha,
                                observacion = o.Observacion
                            }).ToList();

                        result.Add(new
                        {
                            id = cveEnvio,
                            cveVacante = reader.IsDBNull(1) ? (int?)null : reader.GetInt32(1),
                            folio = $"POST-{id}-{reader[1]}",
                            fechaEnvio = reader.IsDBNull(2) ? "" : reader.GetString(2),
                            colocado = reader.IsDBNull(3) ? "N" : reader.GetString(3),
                            status = reader.IsDBNull(4) ? 1 : reader.GetInt32(4),
                            vacante = new
                            {
                                id = reader.IsDBNull(1) ? (int?)null : reader.GetInt32(1),
                                noVacante = reader.IsDBNull(5) ? "" : reader.GetString(5),
                                puestoOfrecido = reader.IsDBNull(6) ? "" : reader.GetString(6),
                                empresa = new
                                {
                                    nombre = reader.IsDBNull(7) ? "" : reader.GetString(7)
                                }
                            },
                            seguimientos = appObs
                        });
                    }
                }
            }

            return Ok(result);
        }

        [HttpGet("seguimiento/vinculados")]
        public async Task<IActionResult> GetBuscadoresVinculados([FromQuery] int? cveUnOperativa, [FromQuery] string? mesAtencion)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized(new { error = "No autorizado." });
            }
            int loggedInUserId = int.Parse(userIdClaim);
            var loggedInUser = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == loggedInUserId);
            if (loggedInUser == null)
            {
                return NotFound(new { error = "Usuario no encontrado." });
            }

            int idRol = loggedInUser.IdRol ?? 2;
            int? targetOfficeId = null;

            if (idRol == 1) // Administrador
            {
                if (cveUnOperativa.HasValue && cveUnOperativa.Value > 0)
                {
                    targetOfficeId = cveUnOperativa.Value;
                }
            }
            else // Consejero, Operador
            {
                targetOfficeId = loggedInUser.CveUnOperativa ?? 0;
            }

            int? filterYear = null;
            int? filterMonth = null;
            if (!string.IsNullOrEmpty(mesAtencion))
            {
                var parts = mesAtencion.Split('-');
                if (parts.Length == 2 && int.TryParse(parts[0], out int y) && int.TryParse(parts[1], out int m))
                {
                    filterYear = y;
                    filterMonth = m;
                }
            }

            var query = _context.EnvioSeguimientos
                .Include(e => e.Solicitante)
                .Include(e => e.Vacante!)
                    .ThenInclude(v => v.Empresa)
                .Where(e => e.Status == 1 || e.Status == 2)
                .AsQueryable();

            if ((targetOfficeId.HasValue && targetOfficeId.Value > 0) || (filterYear.HasValue && filterMonth.HasValue))
            {
                var attentionQuery = _context.AtencionesSolicitante.AsQueryable();
                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                {
                    attentionQuery = attentionQuery.Where(a => a.CveUnOperativa == targetOfficeId.Value);
                }
                if (filterYear.HasValue && filterMonth.HasValue)
                {
                    attentionQuery = attentionQuery.Where(a => a.Fecha.HasValue && a.Fecha.Value.Year == filterYear.Value && a.Fecha.Value.Month == filterMonth.Value);
                }

                var seekerIds = await attentionQuery
                    .Where(a => a.CveSolicitante.HasValue)
                    .Select(a => a.CveSolicitante!.Value)
                    .Distinct()
                    .ToListAsync();

                query = query.Where(e => seekerIds.Contains(e.CveSolicitante ?? 0));
            }

            var vinculados = await query
                .OrderByDescending(e => e.CveEnvio)
                .ToListAsync();

            var cveAtenciones = vinculados.Where(v => v.CveAtencion.HasValue).Select(v => v.CveAtencion!.Value).Distinct().ToList();
            var observaciones = await _context.SolicitantesObservacion
                .Where(o => cveAtenciones.Contains(o.CveAtencion))
                .OrderByDescending(o => o.CveObservacion)
                .ToListAsync();

            var diccionarioOcupaciones = await _context.DiccionarioOcupacion
                .ToDictionaryAsync(d => d.CveOcupacion, d => $"{d.PuestosInclusivos} {d.DenominacionesNeutras}".Trim());

            var result = vinculados
                .Where(e => e.Solicitante != null)
                .Select(e => {
                    string? inclusiveTerms = null;
                    if (e.Vacante != null && e.Vacante.CveOcupacion.HasValue && diccionarioOcupaciones.TryGetValue(e.Vacante.CveOcupacion.Value, out var terms))
                    {
                        inclusiveTerms = terms;
                    }
                    var matchScoreObj = (e.Solicitante != null && e.Vacante != null) ? EmpresasController.CalculateMatchScore(e.Vacante, e.Solicitante, inclusiveTerms) : null;
                    return new
                    {
                        id = e.CveEnvio,
                        fechaEnvio = e.FechaEnvio?.ToString("yyyy-MM-dd") ?? DateTime.Today.ToString("yyyy-MM-dd"),
                        status = e.Status ?? 1,
                        statusDesc = e.Status == 1 ? "Postulado" : e.Status == 2 ? "Entrevista" : "En Proceso",
                        buscador = new
                        {
                            id = e.Solicitante!.CveSolicitante,
                            nombre = e.Solicitante.Nombre ?? "",
                            paterno = e.Solicitante.Paterno ?? "",
                            materno = e.Solicitante.Materno ?? "",
                            curp = e.Solicitante.Curp ?? "",
                            telefono = e.Solicitante.Telefono ?? ""
                        },
                        vacante = new
                        {
                            id = e.CveVacante,
                            noVacante = e.Vacante?.NoVacante ?? $"VAC-{e.CveVacante}",
                            puestoOfrecido = e.Vacante?.PuestoOfrecido ?? "Puesto Confidencial",
                            empresa = e.Vacante?.Empresa?.Nombre ?? "Empresa Confidencial"
                        },
                        match = matchScoreObj != null ? new
                        {
                            scorePuesto = matchScoreObj.ScorePuesto,
                            scoreOcupacion = matchScoreObj.ScoreOcupacion,
                            scoreExperiencia = matchScoreObj.ScoreExperiencia,
                            scoreActividades = matchScoreObj.ScoreActividades,
                            scoreCompetencias = matchScoreObj.ScoreCompetencias,
                            scoreEscolaridad = matchScoreObj.ScoreEscolaridad,
                            scoreTotal = matchScoreObj.ScoreTotal
                        } : null,
                        seguimientos = observaciones.Where(o => o.CveAtencion == e.CveAtencion).Select(o => new {
                            id = o.CveObservacion,
                            fecha = o.Fecha?.ToString("yyyy-MM-dd") ?? "",
                            observacion = o.Observacion ?? "",
                            cveUser = o.CveUser
                        }).ToList()
                    };
                })
                .ToList();

            return Ok(result);
        }

        [HttpGet("seguimiento/sin-vinculacion")]
        public async Task<IActionResult> GetBuscadoresSinVinculacion([FromQuery] int? cveUnOperativa, [FromQuery] string? mesAtencion)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized(new { error = "No autorizado." });
            }
            int loggedInUserId = int.Parse(userIdClaim);
            var loggedInUser = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == loggedInUserId);
            if (loggedInUser == null)
            {
                return NotFound(new { error = "Usuario no encontrado." });
            }

            int idRol = loggedInUser.IdRol ?? 2;
            int? targetOfficeId = null;

            if (idRol == 1) // Administrador
            {
                if (cveUnOperativa.HasValue && cveUnOperativa.Value > 0)
                {
                    targetOfficeId = cveUnOperativa.Value;
                }
            }
            else // Consejero, Operador
            {
                targetOfficeId = loggedInUser.CveUnOperativa ?? 0;
            }

            int? filterYear = null;
            int? filterMonth = null;
            if (!string.IsNullOrEmpty(mesAtencion))
            {
                var parts = mesAtencion.Split('-');
                if (parts.Length == 2 && int.TryParse(parts[0], out int y) && int.TryParse(parts[1], out int m))
                {
                    filterYear = y;
                    filterMonth = m;
                }
            }

            var citedQuery = _context.AtencionesSolicitante
                .Where(a => a.CveSolicitante.HasValue)
                .AsQueryable();

            if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
            {
                citedQuery = citedQuery.Where(a => a.CveUnOperativa == targetOfficeId.Value);
            }
            if (filterYear.HasValue && filterMonth.HasValue)
            {
                citedQuery = citedQuery.Where(a => a.Fecha.HasValue && a.Fecha.Value.Year == filterYear.Value && a.Fecha.Value.Month == filterMonth.Value);
            }

            var citedSeekerIds = await citedQuery
                .Select(a => a.CveSolicitante!.Value)
                .Distinct()
                .ToListAsync();

            var linkedSeekerIds = await _context.EnvioSeguimientos
                .Where(e => e.CveSolicitante.HasValue)
                .Select(e => e.CveSolicitante!.Value)
                .Distinct()
                .ToListAsync();

            var targetSeekerIds = citedSeekerIds.Except(linkedSeekerIds).ToList();

            var seekers = await _context.Solicitantes
                .Where(s => targetSeekerIds.Contains(s.CveSolicitante))
                .ToListAsync();

            var lastAppointmentsQuery = _context.AtencionesSolicitante
                .Where(a => a.CveSolicitante.HasValue && targetSeekerIds.Contains(a.CveSolicitante.Value))
                .AsQueryable();

            if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
            {
                lastAppointmentsQuery = lastAppointmentsQuery.Where(a => a.CveUnOperativa == targetOfficeId.Value);
            }
            if (filterYear.HasValue && filterMonth.HasValue)
            {
                lastAppointmentsQuery = lastAppointmentsQuery.Where(a => a.Fecha.HasValue && a.Fecha.Value.Year == filterYear.Value && a.Fecha.Value.Month == filterMonth.Value);
            }

            var lastAppointments = await lastAppointmentsQuery.ToListAsync();

            var lastAppointmentsMap = lastAppointments
                .GroupBy(a => a.CveSolicitante!.Value)
                .ToDictionary(
                    g => g.Key,
                    g => g.OrderByDescending(a => a.Fecha).ThenByDescending(a => a.CveAtencion).FirstOrDefault()
                );

            var result = seekers.Select(s => {
                var lastCita = lastAppointmentsMap.TryGetValue(s.CveSolicitante, out var cita) ? cita : null;
                return new
                {
                    id = s.CveSolicitante,
                    nombre = s.Nombre ?? "",
                    paterno = s.Paterno ?? "",
                    materno = s.Materno ?? "",
                    curp = s.Curp ?? "",
                    telefono = s.Telefono ?? "",
                    email = s.Email ?? "",
                    folio = s.Folio ?? "",
                    publicarBUE = s.PublicarBUE,
                    ultimaCita = lastCita != null ? new {
                        fecha = lastCita.Fecha?.ToString("yyyy-MM-dd") ?? "",
                        hora = lastCita.Hora ?? "10:00 AM",
                        estatus = lastCita.CveEstatusCita == 1 ? "Pendiente" : lastCita.CveEstatusCita == 2 ? "Atendido" : lastCita.CveEstatusCita == 3 ? "Cancelado" : "Pendiente"
                    } : null
                };
            }).ToList();

            return Ok(result);
        }

        [HttpGet("seguimiento/buscadores")]
        public async Task<IActionResult> GetSeguimientoBuscadores([FromQuery] string? subTab, [FromQuery] int? cveUnOperativa, [FromQuery] string? mesAtencion)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized(new { error = "No autorizado." });
            }
            int loggedInUserId = int.Parse(userIdClaim);
            var loggedInUser = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == loggedInUserId);
            if (loggedInUser == null)
            {
                return NotFound(new { error = "Usuario no encontrado." });
            }

            int idRol = loggedInUser.IdRol ?? 2;
            int? targetOfficeId = null;
            if (idRol == 1) // Administrador
            {
                if (cveUnOperativa.HasValue && cveUnOperativa.Value > 0)
                {
                    targetOfficeId = cveUnOperativa.Value;
                }
            }
            else
            {
                targetOfficeId = loggedInUser.CveUnOperativa ?? 0;
            }

            int? filterYear = null;
            int? filterMonth = null;
            if (!string.IsNullOrEmpty(mesAtencion))
            {
                var parts = mesAtencion.Split('-');
                if (parts.Length == 2 && int.TryParse(parts[0], out int y) && int.TryParse(parts[1], out int m))
                {
                    filterYear = y;
                    filterMonth = m;
                }
            }

            if (!filterYear.HasValue || !filterMonth.HasValue)
            {
                // La búsqueda se realiza únicamente cuando el usuario proporciona el mes de atención
                return Ok(new List<object>());
            }

            string normSubTab = (subTab ?? "postulados-proceso").ToLower().Trim();
            string spSubTab = normSubTab switch
            {
                "citados-sin-postulacion" => "CITADOS_SIN_POSTULACION",
                "citados-eventos" => "CITADOS_EVENTOS",
                "postulados-rechazados" => "POSTULADOS_RECHAZADOS",
                "postulados-colocados" => "POSTULADOS_COLOCADOS",
                _ => "POSTULADOS_PROCESO"
            };

            // Intentar ejecutar Stored Procedure primero
            try
            {
                var conn = _context.Database.GetDbConnection();
                using var command = conn.CreateCommand();
                command.CommandText = "sp_Seguimiento_Buscadores";
                command.CommandType = System.Data.CommandType.StoredProcedure;

                var pSub = command.CreateParameter();
                pSub.ParameterName = "@SubTab";
                pSub.Value = spSubTab;
                command.Parameters.Add(pSub);

                var pOff = command.CreateParameter();
                pOff.ParameterName = "@CveUnOperativa";
                pOff.Value = (object?)targetOfficeId ?? DBNull.Value;
                command.Parameters.Add(pOff);

                var pMes = command.CreateParameter();
                pMes.ParameterName = "@MesAtencion";
                pMes.Value = (object?)mesAtencion ?? DBNull.Value;
                command.Parameters.Add(pMes);

                if (conn.State != System.Data.ConnectionState.Open)
                    await _context.Database.OpenConnectionAsync();

                var spList = new List<object>();
                using var reader = await command.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    if (spSubTab == "CITADOS_SIN_POSTULACION")
                    {
                        spList.Add(new
                        {
                            id = reader["Id"],
                            nombre = reader["Nombre"]?.ToString() ?? "",
                            paterno = reader["Paterno"]?.ToString() ?? "",
                            materno = reader["Materno"]?.ToString() ?? "",
                            folio = reader["Folio"]?.ToString() ?? "",
                            curp = reader["Curp"]?.ToString() ?? "",
                            telefono = reader["Telefono"]?.ToString() ?? "",
                            email = reader["Email"]?.ToString() ?? "",
                            ultimaCita = new
                            {
                                fecha = reader["UltimaCitaFecha"]?.ToString() ?? "",
                                hora = reader["UltimaCitaHora"]?.ToString() ?? "",
                                estatus = reader["UltimaCitaEstatus"]?.ToString() ?? ""
                            }
                        });
                    }
                    else if (spSubTab == "CITADOS_EVENTOS")
                    {
                        spList.Add(new
                        {
                            id = reader["Id"],
                            nombre = reader["Nombre"]?.ToString() ?? "",
                            paterno = reader["Paterno"]?.ToString() ?? "",
                            materno = reader["Materno"]?.ToString() ?? "",
                            folio = reader["Folio"]?.ToString() ?? "",
                            curp = reader["Curp"]?.ToString() ?? "",
                            telefono = reader["Telefono"]?.ToString() ?? "",
                            email = reader["Email"]?.ToString() ?? "",
                            cveAtencion = reader["CveAtencion"] != DBNull.Value ? Convert.ToInt32(reader["CveAtencion"]) : 0,
                            cveEvento = reader["CveEvento"] != DBNull.Value ? Convert.ToInt32(reader["CveEvento"]) : 0,
                            nombreEvento = reader["NombreEvento"]?.ToString() ?? "Evento Institucional",
                            cveSolicitudActiva = reader["CveSolicitudActiva"] != DBNull.Value ? Convert.ToInt32(reader["CveSolicitudActiva"]) : (int?)null,
                            solicitudEstatus = reader["SolicitudEstatus"] != DBNull.Value ? Convert.ToInt32(reader["SolicitudEstatus"]) : 0,
                            buscadorEstatus = reader["BuscadorEstatus"]?.ToString() ?? "A",
                            totalObservaciones = reader["TotalObservaciones"] != DBNull.Value ? Convert.ToInt32(reader["TotalObservaciones"]) : 0,
                            ultimaObservacionTexto = reader["UltimaObservacionTexto"]?.ToString() ?? "",
                            ultimaObservacionFecha = reader["UltimaObservacionFecha"]?.ToString() ?? "",
                            estatusSeguimiento = reader["EstatusSeguimiento"]?.ToString() ?? "PENDIENTE",
                            ultimaCita = new
                            {
                                cveAtencion = reader["CveAtencion"] != DBNull.Value ? Convert.ToInt32(reader["CveAtencion"]) : 0,
                                fecha = reader["UltimaCitaFecha"]?.ToString() ?? "",
                                hora = reader["UltimaCitaHora"]?.ToString() ?? "",
                                estatus = reader["UltimaCitaEstatus"]?.ToString() ?? "Registrado",
                                cveEstatusCita = reader["CveEstatusCita"] != DBNull.Value ? Convert.ToInt32(reader["CveEstatusCita"]) : 1
                            }
                        });
                    }
                    else if (spSubTab == "POSTULADOS_RECHAZADOS")
                    {
                        spList.Add(new
                        {
                            id = reader["Id"],
                            buscador = new
                            {
                                id = reader["BuscadorId"],
                                nombre = reader["Nombre"]?.ToString() ?? "",
                                paterno = reader["Paterno"]?.ToString() ?? "",
                                materno = reader["Materno"]?.ToString() ?? "",
                                folio = reader["Folio"]?.ToString() ?? "",
                                curp = reader["Curp"]?.ToString() ?? "",
                                telefono = reader["Telefono"]?.ToString() ?? "",
                                email = reader["Email"]?.ToString() ?? ""
                            },
                            vacante = new
                            {
                                id = reader["VacanteId"],
                                noVacante = reader["NoVacante"]?.ToString() ?? "",
                                puestoOfrecido = reader["PuestoOfrecido"]?.ToString() ?? "",
                                empresa = reader["EmpresaNombre"]?.ToString() ?? ""
                            },
                            fechaEnvio = reader["FechaEnvio"]?.ToString() ?? "",
                            fechaRechazo = reader["FechaRechazo"]?.ToString() ?? "",
                            status = 3,
                            statusDesc = "Rechazado",
                            observacion = reader["Observacion"]?.ToString() ?? ""
                        });
                    }
                    else if (spSubTab == "POSTULADOS_COLOCADOS")
                    {
                        spList.Add(new
                        {
                            id = reader["Id"],
                            buscador = new
                            {
                                id = reader["BuscadorId"],
                                nombre = reader["Nombre"]?.ToString() ?? "",
                                paterno = reader["Paterno"]?.ToString() ?? "",
                                materno = reader["Materno"]?.ToString() ?? "",
                                folio = reader["Folio"]?.ToString() ?? "",
                                curp = reader["Curp"]?.ToString() ?? "",
                                telefono = reader["Telefono"]?.ToString() ?? "",
                                email = reader["Email"]?.ToString() ?? ""
                            },
                            vacante = new
                            {
                                id = reader["VacanteId"],
                                noVacante = reader["NoVacante"]?.ToString() ?? "",
                                puestoOfrecido = reader["PuestoOfrecido"]?.ToString() ?? "",
                                empresa = reader["EmpresaNombre"]?.ToString() ?? "",
                                salario = reader["Salario"] != DBNull.Value ? Convert.ToDecimal(reader["Salario"]) : 0m
                            },
                            fechaEnvio = reader["FechaEnvio"]?.ToString() ?? "",
                            fechaCol = reader["FechaCol"]?.ToString() ?? "",
                            status = 4,
                            statusDesc = "Colocado",
                            observacion = reader["Observacion"]?.ToString() ?? ""
                        });
                    }
                    else // POSTULADOS_PROCESO
                    {
                        spList.Add(new
                        {
                            id = reader["Id"],
                            buscador = new
                            {
                                id = reader["BuscadorId"],
                                nombre = reader["Nombre"]?.ToString() ?? "",
                                paterno = reader["Paterno"]?.ToString() ?? "",
                                materno = reader["Materno"]?.ToString() ?? "",
                                folio = reader["Folio"]?.ToString() ?? "",
                                curp = reader["Curp"]?.ToString() ?? "",
                                telefono = reader["Telefono"]?.ToString() ?? "",
                                email = reader["Email"]?.ToString() ?? ""
                            },
                            vacante = new
                            {
                                id = reader["VacanteId"],
                                noVacante = reader["NoVacante"]?.ToString() ?? "",
                                puestoOfrecido = reader["PuestoOfrecido"]?.ToString() ?? "",
                                empresa = reader["EmpresaNombre"]?.ToString() ?? ""
                            },
                            fechaEnvio = reader["FechaEnvio"]?.ToString() ?? "",
                            status = reader["Status"] != DBNull.Value ? Convert.ToInt32(reader["Status"]) : 1,
                            statusDesc = reader["StatusDesc"]?.ToString() ?? "En Proceso",
                            observacion = reader["Observacion"]?.ToString() ?? ""
                        });
                    }
                }
                return Ok(spList);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[sp_Seguimiento_Buscadores] Fallback EF Core: {ex.Message}");
            }

            // Fallback EF Core
            if (spSubTab == "CITADOS_SIN_POSTULACION")
            {
                var citedQuery = _context.AtencionesSolicitante.Where(a => a.CveSolicitante.HasValue).AsQueryable();
                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                    citedQuery = citedQuery.Where(a => a.CveUnOperativa == targetOfficeId.Value);
                if (filterYear.HasValue && filterMonth.HasValue)
                    citedQuery = citedQuery.Where(a => a.Fecha.HasValue && a.Fecha.Value.Year == filterYear.Value && a.Fecha.Value.Month == filterMonth.Value);

                var citedSeekerIds = await citedQuery.Select(a => a.CveSolicitante!.Value).Distinct().ToListAsync();
                var linkedSeekerIds = await _context.EnvioSeguimientos.Where(e => e.CveSolicitante.HasValue).Select(e => e.CveSolicitante!.Value).Distinct().ToListAsync();
                var targetSeekerIds = citedSeekerIds.Except(linkedSeekerIds).ToList();

                var seekers = await _context.Solicitantes.Where(s => targetSeekerIds.Contains(s.CveSolicitante)).ToListAsync();
                var lastAppts = await _context.AtencionesSolicitante.Where(a => a.CveSolicitante.HasValue && targetSeekerIds.Contains(a.CveSolicitante.Value)).ToListAsync();
                var lastApptsMap = lastAppts.GroupBy(a => a.CveSolicitante!.Value).ToDictionary(g => g.Key, g => g.OrderByDescending(a => a.Fecha).ThenByDescending(a => a.CveAtencion).FirstOrDefault());

                var list = seekers.Select(s => {
                    var lastCita = lastApptsMap.TryGetValue(s.CveSolicitante, out var cita) ? cita : null;
                    return new
                    {
                        id = s.CveSolicitante,
                        nombre = s.Nombre ?? "",
                        paterno = s.Paterno ?? "",
                        materno = s.Materno ?? "",
                        curp = s.Curp ?? "",
                        telefono = s.Telefono ?? "",
                        email = s.Email ?? "",
                        folio = s.Folio ?? "",
                        publicarBUE = s.PublicarBUE,
                        ultimaCita = lastCita != null ? new
                        {
                            fecha = lastCita.Fecha?.ToString("yyyy-MM-dd") ?? "",
                            hora = lastCita.Hora ?? "10:00 AM",
                            estatus = lastCita.CveEstatusCita == 1 ? "Pendiente" : lastCita.CveEstatusCita == 2 ? "Atendido" : lastCita.CveEstatusCita == 3 ? "Cancelado" : "Pendiente"
                        } : null
                    };
                }).ToList();
                return Ok(list);
            }
            else if (spSubTab == "CITADOS_EVENTOS")
            {
                var citedQuery = _context.AtencionesSolicitante
                    .Where(a => a.CveSolicitante.HasValue && (a.ChkEvento == 1 || (a.CveEvento ?? 0) > 0))
                    .AsQueryable();

                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                    citedQuery = citedQuery.Where(a => a.CveUnOperativa == targetOfficeId.Value);
                if (filterYear.HasValue && filterMonth.HasValue)
                    citedQuery = citedQuery.Where(a => a.Fecha.HasValue && a.Fecha.Value.Year == filterYear.Value && a.Fecha.Value.Month == filterMonth.Value);

                var citedSeekerIds = await citedQuery.Select(a => a.CveSolicitante!.Value).Distinct().ToListAsync();
                var seekers = await _context.Solicitantes.Where(s => citedSeekerIds.Contains(s.CveSolicitante)).ToListAsync();
                var lastAppts = await _context.AtencionesSolicitante
                    .Where(a => a.CveSolicitante.HasValue && citedSeekerIds.Contains(a.CveSolicitante.Value) && (a.ChkEvento == 1 || (a.CveEvento ?? 0) > 0))
                    .ToListAsync();
                var lastApptsMap = lastAppts.GroupBy(a => a.CveSolicitante!.Value).ToDictionary(g => g.Key, g => g.OrderByDescending(a => a.Fecha).ThenByDescending(a => a.CveAtencion).FirstOrDefault());

                var allSolicitudes = await _context.Solicitudes.Where(s => citedSeekerIds.Contains(s.CveSolicitante)).ToListAsync();
                var activeSolMap = allSolicitudes.GroupBy(s => s.CveSolicitante).ToDictionary(g => g.Key, g => g.OrderBy(s => s.Estatus == 1 ? 0 : 1).ThenByDescending(s => s.CveSolicitud).FirstOrDefault());

                var list = seekers.Select(s => {
                    var lastCita = lastApptsMap.TryGetValue(s.CveSolicitante, out var cita) ? cita : null;
                    var activeSol = activeSolMap.TryGetValue(s.CveSolicitante, out var sol) ? sol : null;
                    string estatusSeg = "PENDIENTE";
                    if (s.Estatus == "I" || (activeSol != null && (activeSol.Estatus == 2 || activeSol.Estatus == 4)))
                    {
                        estatusSeg = "INACTIVO";
                    }
                    else if (lastCita?.CveEstatusCita == 2)
                    {
                        estatusSeg = "ATENDIDO";
                    }

                    return new
                    {
                        id = s.CveSolicitante,
                        nombre = s.Nombre ?? "",
                        paterno = s.Paterno ?? "",
                        materno = s.Materno ?? "",
                        curp = s.Curp ?? "",
                        telefono = s.Telefono ?? "",
                        email = s.Email ?? "",
                        folio = s.Folio ?? "",
                        publicarBUE = s.PublicarBUE,
                        cveAtencion = lastCita?.CveAtencion ?? 0,
                        cveEvento = lastCita?.CveEvento ?? 0,
                        nombreEvento = "Evento Institucional",
                        cveSolicitudActiva = activeSol?.CveSolicitud,
                        solicitudEstatus = activeSol?.Estatus ?? 0,
                        buscadorEstatus = s.Estatus ?? "A",
                        totalObservaciones = 0,
                        ultimaObservacionTexto = "",
                        ultimaObservacionFecha = "",
                        estatusSeguimiento = estatusSeg,
                        ultimaCita = lastCita != null ? new
                        {
                            cveAtencion = lastCita.CveAtencion,
                            fecha = lastCita.Fecha?.ToString("yyyy-MM-dd") ?? "",
                            hora = lastCita.Hora ?? "10:00 AM",
                            estatus = lastCita.CveEstatusCita == 1 ? "Pendiente" : lastCita.CveEstatusCita == 2 ? "Atendido" : lastCita.CveEstatusCita == 3 ? "Cancelado" : "Pendiente",
                            cveEstatusCita = lastCita.CveEstatusCita ?? 1
                        } : null
                    };
                }).ToList();
                return Ok(list);
            }
            else if (spSubTab == "POSTULADOS_RECHAZADOS")
            {
                var query = _context.EnvioSeguimientos
                    .Include(e => e.Solicitante)
                    .Include(e => e.Vacante!).ThenInclude(v => v.Empresa)
                    .Where(e => e.Status == 3 || e.Rechazado == "S" || e.FechaRechazo != null)
                    .AsQueryable();

                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                    query = query.Where(e => e.Vacante != null && e.Vacante.CveUnOpertiva == targetOfficeId.Value);
                if (filterYear.HasValue && filterMonth.HasValue)
                    query = query.Where(e => (e.FechaRechazo.HasValue && e.FechaRechazo.Value.Year == filterYear.Value && e.FechaRechazo.Value.Month == filterMonth.Value) ||
                                             (e.FechaEnvio.HasValue && e.FechaEnvio.Value.Year == filterYear.Value && e.FechaEnvio.Value.Month == filterMonth.Value));

                var envios = await query.OrderByDescending(e => e.FechaRechazo ?? e.FechaEnvio).ToListAsync();
                var list = envios.Where(e => e.Solicitante != null).Select(e => new
                {
                    id = e.CveEnvio,
                    buscador = new
                    {
                        id = e.Solicitante!.CveSolicitante,
                        nombre = e.Solicitante.Nombre ?? "",
                        paterno = e.Solicitante.Paterno ?? "",
                        materno = e.Solicitante.Materno ?? "",
                        curp = e.Solicitante.Curp ?? "",
                        telefono = e.Solicitante.Telefono ?? "",
                        email = e.Solicitante.Email ?? "",
                        folio = e.Solicitante.Folio ?? ""
                    },
                    vacante = new
                    {
                        id = e.CveVacante,
                        noVacante = e.Vacante?.NoVacante ?? $"VAC-{e.CveVacante}",
                        puestoOfrecido = e.Vacante?.PuestoOfrecido ?? "Puesto Confidencial",
                        empresa = e.Vacante?.Empresa?.Nombre ?? "Empresa Confidencial"
                    },
                    fechaEnvio = e.FechaEnvio?.ToString("yyyy-MM-dd") ?? "",
                    fechaRechazo = e.FechaRechazo?.ToString("yyyy-MM-dd") ?? "",
                    status = 3,
                    statusDesc = "Rechazado",
                    observacion = e.Observacion ?? "No contratado por la empresa"
                }).ToList();
                return Ok(list);
            }
            else if (spSubTab == "POSTULADOS_COLOCADOS")
            {
                var query = _context.EnvioSeguimientos
                    .Include(e => e.Solicitante)
                    .Include(e => e.Vacante!).ThenInclude(v => v.Empresa)
                    .Where(e => e.Status == 4 || e.Colocado == "S" || e.FechaCol != null)
                    .AsQueryable();

                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                    query = query.Where(e => e.Vacante != null && e.Vacante.CveUnOpertiva == targetOfficeId.Value);
                if (filterYear.HasValue && filterMonth.HasValue)
                    query = query.Where(e => (e.FechaCol.HasValue && e.FechaCol.Value.Year == filterYear.Value && e.FechaCol.Value.Month == filterMonth.Value) ||
                                             (e.FechaEnvio.HasValue && e.FechaEnvio.Value.Year == filterYear.Value && e.FechaEnvio.Value.Month == filterMonth.Value));

                var envios = await query.OrderByDescending(e => e.FechaCol ?? e.FechaEnvio).ToListAsync();
                var list = envios.Where(e => e.Solicitante != null).Select(e => new
                {
                    id = e.CveEnvio,
                    buscador = new
                    {
                        id = e.Solicitante!.CveSolicitante,
                        nombre = e.Solicitante.Nombre ?? "",
                        paterno = e.Solicitante.Paterno ?? "",
                        materno = e.Solicitante.Materno ?? "",
                        curp = e.Solicitante.Curp ?? "",
                        telefono = e.Solicitante.Telefono ?? "",
                        email = e.Solicitante.Email ?? "",
                        folio = e.Solicitante.Folio ?? ""
                    },
                    vacante = new
                    {
                        id = e.CveVacante,
                        noVacante = e.Vacante?.NoVacante ?? $"VAC-{e.CveVacante}",
                        puestoOfrecido = e.Vacante?.PuestoOfrecido ?? "Puesto Confidencial",
                        empresa = e.Vacante?.Empresa?.Nombre ?? "Empresa Confidencial",
                        salario = e.Vacante?.Salario ?? 0m
                    },
                    fechaEnvio = e.FechaEnvio?.ToString("yyyy-MM-dd") ?? "",
                    fechaCol = e.FechaCol?.ToString("yyyy-MM-dd") ?? "",
                    status = 4,
                    statusDesc = "Colocado",
                    observacion = e.Observacion ?? "Contratación exitosa"
                }).ToList();
                return Ok(list);
            }
            else // POSTULADOS_PROCESO
            {
                var query = _context.EnvioSeguimientos
                    .Include(e => e.Solicitante)
                    .Include(e => e.Vacante!).ThenInclude(v => v.Empresa)
                    .Where(e => (e.Status == 1 || e.Status == 2 || (e.Status == null && e.Colocado != "S" && e.Rechazado != "S")))
                    .AsQueryable();

                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                    query = query.Where(e => e.Vacante != null && e.Vacante.CveUnOpertiva == targetOfficeId.Value);
                if (filterYear.HasValue && filterMonth.HasValue)
                    query = query.Where(e => e.FechaEnvio.HasValue && e.FechaEnvio.Value.Year == filterYear.Value && e.FechaEnvio.Value.Month == filterMonth.Value);

                var envios = await query.OrderByDescending(e => e.FechaEnvio).ToListAsync();
                var list = envios.Where(e => e.Solicitante != null).Select(e => new
                {
                    id = e.CveEnvio,
                    buscador = new
                    {
                        id = e.Solicitante!.CveSolicitante,
                        nombre = e.Solicitante.Nombre ?? "",
                        paterno = e.Solicitante.Paterno ?? "",
                        materno = e.Solicitante.Materno ?? "",
                        curp = e.Solicitante.Curp ?? "",
                        telefono = e.Solicitante.Telefono ?? "",
                        email = e.Solicitante.Email ?? "",
                        folio = e.Solicitante.Folio ?? ""
                    },
                    vacante = new
                    {
                        id = e.CveVacante,
                        noVacante = e.Vacante?.NoVacante ?? $"VAC-{e.CveVacante}",
                        puestoOfrecido = e.Vacante?.PuestoOfrecido ?? "Puesto Confidencial",
                        empresa = e.Vacante?.Empresa?.Nombre ?? "Empresa Confidencial"
                    },
                    fechaEnvio = e.FechaEnvio?.ToString("yyyy-MM-dd") ?? "",
                    status = e.Status ?? 1,
                    statusDesc = e.Status == 2 ? "Entrevista" : "En Proceso",
                    observacion = e.Observacion ?? ""
                }).ToList();
                return Ok(list);
            }
        }

        [HttpGet("seguimiento/ofertas")]
        public async Task<IActionResult> GetSeguimientoOfertas([FromQuery] string? subTab, [FromQuery] int? cveUnOperativa, [FromQuery] string? mesAtencion)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized(new { error = "No autorizado." });
            }
            int loggedInUserId = int.Parse(userIdClaim);
            var loggedInUser = await _context.Users.FirstOrDefaultAsync(u => u.CveUser == loggedInUserId);
            if (loggedInUser == null)
            {
                return NotFound(new { error = "Usuario no encontrado." });
            }

            int idRol = loggedInUser.IdRol ?? 2;
            int? targetOfficeId = null;
            if (idRol == 1) // Administrador
            {
                if (cveUnOperativa.HasValue && cveUnOperativa.Value > 0)
                {
                    targetOfficeId = cveUnOperativa.Value;
                }
            }
            else
            {
                targetOfficeId = loggedInUser.CveUnOperativa ?? 0;
            }

            int? filterYear = null;
            int? filterMonth = null;
            if (!string.IsNullOrEmpty(mesAtencion))
            {
                var parts = mesAtencion.Split('-');
                if (parts.Length == 2 && int.TryParse(parts[0], out int y) && int.TryParse(parts[1], out int m))
                {
                    filterYear = y;
                    filterMonth = m;
                }
            }

            if (!filterYear.HasValue || !filterMonth.HasValue)
            {
                // La búsqueda se realiza únicamente cuando el usuario proporciona el mes de atención
                return Ok(new List<object>());
            }

            string normSubTab = (subTab ?? "con-postulaciones").ToLower().Trim();
            string spSubTab = normSubTab switch
            {
                "sin-postulaciones" => "SIN_POSTULACIONES",
                "caducadas-sin-postulaciones" => "CADUCADAS_SIN_POSTULACIONES",
                _ => "CON_POSTULACIONES"
            };

            // Intentar ejecutar Stored Procedure primero
            try
            {
                var conn = _context.Database.GetDbConnection();
                using var command = conn.CreateCommand();
                command.CommandText = "sp_Seguimiento_Ofertas";
                command.CommandType = System.Data.CommandType.StoredProcedure;

                var pSub = command.CreateParameter();
                pSub.ParameterName = "@SubTab";
                pSub.Value = spSubTab;
                command.Parameters.Add(pSub);

                var pOff = command.CreateParameter();
                pOff.ParameterName = "@CveUnOperativa";
                pOff.Value = (object?)targetOfficeId ?? DBNull.Value;
                command.Parameters.Add(pOff);

                var pMes = command.CreateParameter();
                pMes.ParameterName = "@MesAtencion";
                pMes.Value = (object?)mesAtencion ?? DBNull.Value;
                command.Parameters.Add(pMes);

                if (conn.State != System.Data.ConnectionState.Open)
                    await _context.Database.OpenConnectionAsync();

                var spList = new List<object>();
                using var reader = await command.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    if (spSubTab == "CON_POSTULACIONES")
                    {
                        spList.Add(new
                        {
                            id = reader["Id"],
                            noVacante = reader["NoVacante"]?.ToString() ?? "",
                            puestoOfrecido = reader["PuestoOfrecido"]?.ToString() ?? "",
                            empresaNombre = reader["EmpresaNombre"]?.ToString() ?? "",
                            cveEmpresa = reader["CveEmpresa"] != DBNull.Value ? Convert.ToInt32(reader["CveEmpresa"]) : 0,
                            municipioNombre = reader["MunicipioNombre"]?.ToString() ?? "",
                            salario = reader["Salario"] != DBNull.Value ? Convert.ToDecimal(reader["Salario"]) : 0m,
                            noPlazas = reader["NoPlazas"] != DBNull.Value ? Convert.ToInt32(reader["NoPlazas"]) : 1,
                            fechaRegistro = reader["FechaRegistro"]?.ToString() ?? "",
                            totalPostulados = reader["TotalPostulados"] != DBNull.Value ? Convert.ToInt32(reader["TotalPostulados"]) : 0,
                            postuladosEnProceso = reader["PostuladosEnProceso"] != DBNull.Value ? Convert.ToInt32(reader["PostuladosEnProceso"]) : 0,
                            postuladosColocados = reader["PostuladosColocados"] != DBNull.Value ? Convert.ToInt32(reader["PostuladosColocados"]) : 0,
                            postuladosRechazados = reader["PostuladosRechazados"] != DBNull.Value ? Convert.ToInt32(reader["PostuladosRechazados"]) : 0
                        });
                    }
                    else if (spSubTab == "SIN_POSTULACIONES")
                    {
                        spList.Add(new
                        {
                            id = reader["Id"],
                            noVacante = reader["NoVacante"]?.ToString() ?? "",
                            puestoOfrecido = reader["PuestoOfrecido"]?.ToString() ?? "",
                            empresaNombre = reader["EmpresaNombre"]?.ToString() ?? "",
                            cveEmpresa = reader["CveEmpresa"] != DBNull.Value ? Convert.ToInt32(reader["CveEmpresa"]) : 0,
                            municipioNombre = reader["MunicipioNombre"]?.ToString() ?? "",
                            salario = reader["Salario"] != DBNull.Value ? Convert.ToDecimal(reader["Salario"]) : 0m,
                            noPlazas = reader["NoPlazas"] != DBNull.Value ? Convert.ToInt32(reader["NoPlazas"]) : 1,
                            fechaRegistro = reader["FechaRegistro"]?.ToString() ?? "",
                            diasActiva = reader["DiasActiva"] != DBNull.Value ? Convert.ToInt32(reader["DiasActiva"]) : 0
                        });
                    }
                    else // CADUCADAS_SIN_POSTULACIONES
                    {
                        spList.Add(new
                        {
                            id = reader["Id"],
                            noVacante = reader["NoVacante"]?.ToString() ?? "",
                            puestoOfrecido = reader["PuestoOfrecido"]?.ToString() ?? "",
                            empresaNombre = reader["EmpresaNombre"]?.ToString() ?? "",
                            cveEmpresa = reader["CveEmpresa"] != DBNull.Value ? Convert.ToInt32(reader["CveEmpresa"]) : 0,
                            municipioNombre = reader["MunicipioNombre"]?.ToString() ?? "",
                            salario = reader["Salario"] != DBNull.Value ? Convert.ToDecimal(reader["Salario"]) : 0m,
                            noPlazas = reader["NoPlazas"] != DBNull.Value ? Convert.ToInt32(reader["NoPlazas"]) : 1,
                            fechaRegistro = reader["FechaRegistro"]?.ToString() ?? "",
                            fechaCancelacion = reader["FechaCancelacion"]?.ToString() ?? "",
                            motivoCancelacion = reader["MotivoCancelacion"]?.ToString() ?? ""
                        });
                    }
                }
                return Ok(spList);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[sp_Seguimiento_Ofertas] Fallback EF Core: {ex.Message}");
            }

            // Fallback EF Core
            var munMap = await _context.CatMunicipios.ToDictionaryAsync(m => m.CveMunicipios, m => m.Nombre ?? "");

            if (spSubTab == "CON_POSTULACIONES")
            {
                var query = _context.Vacantes
                    .Include(v => v.Empresa)
                    .Include(v => v.EnvioSeguimientos)
                    .Where(v => v.Estatus == 1 && v.EnvioSeguimientos.Any())
                    .AsQueryable();

                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                    query = query.Where(v => v.CveUnOpertiva == targetOfficeId.Value);
                if (filterYear.HasValue && filterMonth.HasValue)
                    query = query.Where(v => v.Fecha.HasValue && v.Fecha.Value.Year == filterYear.Value && v.Fecha.Value.Month == filterMonth.Value);

                var vacantes = await query.OrderByDescending(v => v.EnvioSeguimientos.Count).ThenByDescending(v => v.CveVacante).ToListAsync();
                var list = vacantes.Select(v => {
                    var total = v.EnvioSeguimientos.Count;
                    var enProceso = v.EnvioSeguimientos.Count(e => e.Status == 1 || e.Status == 2 || (e.Status == null && e.Colocado != "S" && e.Rechazado != "S"));
                    var colocados = v.EnvioSeguimientos.Count(e => e.Status == 4 || e.Colocado == "S" || e.FechaCol != null);
                    var rechazados = v.EnvioSeguimientos.Count(e => e.Status == 3 || e.Rechazado == "S" || e.FechaRechazo != null);
                    var munNombre = v.CveMunicipio.HasValue && munMap.TryGetValue(v.CveMunicipio.Value, out var mName) ? mName : "Chiapas";
                    return new
                    {
                        id = v.CveVacante,
                        noVacante = v.NoVacante ?? $"VAC-{v.CveVacante}",
                        puestoOfrecido = v.PuestoOfrecido ?? "Puesto Confidencial",
                        empresaNombre = v.Empresa?.Nombre ?? "Empresa Registrada",
                        cveEmpresa = v.CveEmpresa ?? 0,
                        municipioNombre = munNombre,
                        salario = v.Salario ?? 0m,
                        noPlazas = v.NoPlazas ?? 1,
                        fechaRegistro = v.Fecha?.ToString("yyyy-MM-dd") ?? "",
                        totalPostulados = total,
                        postuladosEnProceso = enProceso,
                        postuladosColocados = colocados,
                        postuladosRechazados = rechazados
                    };
                }).ToList();
                return Ok(list);
            }
            else if (spSubTab == "SIN_POSTULACIONES")
            {
                var query = _context.Vacantes
                    .Include(v => v.Empresa)
                    .Include(v => v.EnvioSeguimientos)
                    .Where(v => v.Estatus == 1 && !v.EnvioSeguimientos.Any())
                    .AsQueryable();

                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                    query = query.Where(v => v.CveUnOpertiva == targetOfficeId.Value);
                if (filterYear.HasValue && filterMonth.HasValue)
                    query = query.Where(v => v.Fecha.HasValue && v.Fecha.Value.Year == filterYear.Value && v.Fecha.Value.Month == filterMonth.Value);

                var vacantes = await query.OrderByDescending(v => v.Fecha).ThenByDescending(v => v.CveVacante).ToListAsync();
                var list = vacantes.Select(v => {
                    var munNombre = v.CveMunicipio.HasValue && munMap.TryGetValue(v.CveMunicipio.Value, out var mName) ? mName : "Chiapas";
                    var diasActiva = v.Fecha.HasValue ? (int)(DateTime.Today - v.Fecha.Value).TotalDays : 0;
                    return new
                    {
                        id = v.CveVacante,
                        noVacante = v.NoVacante ?? $"VAC-{v.CveVacante}",
                        puestoOfrecido = v.PuestoOfrecido ?? "Puesto Confidencial",
                        empresaNombre = v.Empresa?.Nombre ?? "Empresa Registrada",
                        cveEmpresa = v.CveEmpresa ?? 0,
                        municipioNombre = munNombre,
                        salario = v.Salario ?? 0m,
                        noPlazas = v.NoPlazas ?? 1,
                        fechaRegistro = v.Fecha?.ToString("yyyy-MM-dd") ?? "",
                        diasActiva = Math.Max(0, diasActiva)
                    };
                }).ToList();
                return Ok(list);
            }
            else // CADUCADAS_SIN_POSTULACIONES
            {
                var query = _context.Vacantes
                    .Include(v => v.Empresa)
                    .Include(v => v.EnvioSeguimientos)
                    .Where(v => (v.Estatus != 1 || v.FechaCancelacion != null) && !v.EnvioSeguimientos.Any())
                    .AsQueryable();

                if (targetOfficeId.HasValue && targetOfficeId.Value > 0)
                    query = query.Where(v => v.CveUnOpertiva == targetOfficeId.Value);
                if (filterYear.HasValue && filterMonth.HasValue)
                    query = query.Where(v => (v.FechaCancelacion.HasValue && v.FechaCancelacion.Value.Year == filterYear.Value && v.FechaCancelacion.Value.Month == filterMonth.Value) ||
                                             (v.Fecha.HasValue && v.Fecha.Value.Year == filterYear.Value && v.Fecha.Value.Month == filterMonth.Value));

                var vacantes = await query.OrderByDescending(v => v.FechaCancelacion ?? v.Fecha).ThenByDescending(v => v.CveVacante).ToListAsync();
                var list = vacantes.Select(v => {
                    var munNombre = v.CveMunicipio.HasValue && munMap.TryGetValue(v.CveMunicipio.Value, out var mName) ? mName : "Chiapas";
                    return new
                    {
                        id = v.CveVacante,
                        noVacante = v.NoVacante ?? $"VAC-{v.CveVacante}",
                        puestoOfrecido = v.PuestoOfrecido ?? "Puesto Confidencial",
                        empresaNombre = v.Empresa?.Nombre ?? "Empresa Registrada",
                        cveEmpresa = v.CveEmpresa ?? 0,
                        municipioNombre = munNombre,
                        salario = v.Salario ?? 0m,
                        noPlazas = v.NoPlazas ?? 1,
                        fechaRegistro = v.Fecha?.ToString("yyyy-MM-dd") ?? "",
                        fechaCancelacion = v.FechaCancelacion?.ToString("yyyy-MM-dd") ?? "",
                        motivoCancelacion = !string.IsNullOrEmpty(v.MotivoCancelacion) ? v.MotivoCancelacion : "Vigencia concluida / Inactiva"
                    };
                }).ToList();
                return Ok(list);
            }
        }

        [HttpGet("seguimiento/ofertas/{id}/postulados")]
        public async Task<IActionResult> GetOfertaPostulados(int id)
        {
            var applications = await _context.EnvioSeguimientos
                .Include(e => e.Solicitante)
                .Include(e => e.Vacante!)
                    .ThenInclude(v => v.Empresa)
                .Where(e => e.CveVacante == id)
                .OrderByDescending(e => e.CveEnvio)
                .ToListAsync();

            var result = applications.Where(e => e.Solicitante != null).Select(e => new
            {
                id = e.CveEnvio,
                fechaEnvio = e.FechaEnvio?.ToString("yyyy-MM-dd") ?? "",
                status = e.Status ?? 1,
                statusDesc = e.Status == 4 || e.Colocado == "S" ? "Colocado" :
                             e.Status == 3 || e.Rechazado == "S" ? "Rechazado" :
                             e.Status == 2 ? "Entrevista" : "En Proceso",
                observacion = e.Observacion ?? "",
                buscador = new
                {
                    id = e.Solicitante!.CveSolicitante,
                    nombre = e.Solicitante.Nombre ?? "",
                    paterno = e.Solicitante.Paterno ?? "",
                    materno = e.Solicitante.Materno ?? "",
                    curp = e.Solicitante.Curp ?? "",
                    telefono = e.Solicitante.Telefono ?? "",
                    email = e.Solicitante.Email ?? ""
                }
            }).ToList();

            return Ok(result);
        }

        public class RegisterPlacementRequest
        {
            public int EnvioId { get; set; }
            public int? PuestoId { get; set; }
            public decimal? SalarioReal { get; set; }
            public string? Observaciones { get; set; }
        }

        public class RegisterFollowUpRequest
        {
            public int ColocacionId { get; set; }
            public string EstatusLaboral { get; set; } = null!;
            public string? Comentarios { get; set; }
        }

        [HttpGet("test-sp")]
        [AllowAnonymous]
        public async Task<IActionResult> TestSp()
        {
            var data = await _context.EnvioSeguimientos.Where(e => e.CveEnvio == 174523).Select(e => new { e.CveEnvio, e.Status, e.Cancelado }).ToListAsync();
            return Ok(data);
        }

        [HttpGet("catalogos/viaseguimiento")]
        public async Task<IActionResult> GetViaSeguimiento()
        {
            var list = new System.Collections.Generic.List<object>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "SELECT CveViaSeguimiento, Descripcion FROM CatViaSeguimiento";
                await _context.Database.OpenConnectionAsync();
                using (var result = await command.ExecuteReaderAsync())
                {
                    while (await result.ReadAsync())
                    {
                        list.Add(new { 
                            id = result.GetInt32(0), 
                            descripcion = result.GetString(1) 
                        });
                    }
                }
                await _context.Database.CloseConnectionAsync();
            }
            return Ok(list);
        }

        [HttpGet("catalogos/clasificcausa")]
        public async Task<IActionResult> GetClasificCausa([FromQuery] int tipoCausa = 1)
        {
            var list = new System.Collections.Generic.List<object>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = $"SELECT CveClasificCausa, Descripcion FROM CatClasificCausa WHERE CveTipoCausa = {tipoCausa}";
                await _context.Database.OpenConnectionAsync();
                using (var result = await command.ExecuteReaderAsync())
                {
                    while (await result.ReadAsync())
                    {
                        list.Add(new { 
                            id = result.GetInt32(0), 
                            descripcion = result.GetString(1) 
                        });
                    }
                }
                await _context.Database.CloseConnectionAsync();
            }
            return Ok(list);
        }

        [HttpGet("catalogos/causas")]
        public async Task<IActionResult> GetCausas([FromQuery] int cveClasificCausa)
        {
            var list = new System.Collections.Generic.List<object>();
            using (var command = _context.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = $"SELECT CveCausa, Descripcion FROM CatCausa WHERE CveClasificCausa = {cveClasificCausa}";
                await _context.Database.OpenConnectionAsync();
                using (var result = await command.ExecuteReaderAsync())
                {
                    while (await result.ReadAsync())
                    {
                        list.Add(new { 
                            id = result.GetInt32(0), 
                            descripcion = result.GetString(1) 
                        });
                    }
                }
                await _context.Database.CloseConnectionAsync();
            }
            return Ok(list);
        }
        
        public class SeguimientoRequestDto
        {
            public int CveVacante { get; set; }
            public int CveSolicitante { get; set; }
            public int CveAtencion { get; set; }
            public string Opcion { get; set; } = "";
            public string? Observaciones { get; set; }
            public string? Contacto { get; set; }
            public int ViaSeg { get; set; }
            public System.Collections.Generic.List<int>? CausasRechazoIds { get; set; }
        }

        [HttpPost("seguimiento/registrar")]
        public async Task<IActionResult> RegistrarSeguimiento([FromBody] SeguimientoRequestDto request)
        {
            var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            var userNameClaim = User.Claims.FirstOrDefault(c => c.Type == System.Security.Claims.ClaimTypes.Name)?.Value;
            
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            string safeUserName = userNameClaim ?? "System";
            if (safeUserName.Length > 20) { safeUserName = safeUserName.Substring(0, 20); }

            try 
            {
                string causasRechazoStr = "";
                if (request.CausasRechazoIds != null && request.CausasRechazoIds.Count > 0)
                {
                    causasRechazoStr = string.Join(",", request.CausasRechazoIds);
                }

                string safeOpcion = (request.Opcion ?? "").Trim();
                if (safeOpcion.Length > 50) safeOpcion = safeOpcion.Substring(0, 50);

                if (safeOpcion.Contains("Colocad", StringComparison.OrdinalIgnoreCase))
                {
                    var envioCheck = await _context.EnvioSeguimientos.FirstOrDefaultAsync(e => e.CveEnvio == request.CveAtencion);
                    if (envioCheck != null)
                    {
                        var minHours = await GetHorasMinimasColocacionAsync(_context);
                        var error72h = ValidateMin72HoursColocacion(envioCheck, minHours);
                        if (error72h != null)
                        {
                            return BadRequest(new { error = error72h });
                        }
                    }
                }

                string? safeContacto = string.IsNullOrWhiteSpace(request.Contacto) ? null : request.Contacto.Trim();
                if (safeContacto != null && safeContacto.Length > 100) safeContacto = safeContacto.Substring(0, 100);

                string? safeObs = string.IsNullOrWhiteSpace(request.Observaciones)
                    ? null
                    : System.Text.RegularExpressions.Regex.Replace(request.Observaciones, "<[^>]+>", " ")
                        .Replace("&nbsp;", " ", StringComparison.OrdinalIgnoreCase)
                        .Trim();
                if (safeObs != null && safeObs.Length > 250) safeObs = safeObs.Substring(0, 250);

                var pCveEnvio = new Microsoft.Data.SqlClient.SqlParameter("@CveEnvio", request.CveAtencion); // Frontend sends Envio ID in CveAtencion
                var pOpcion = new Microsoft.Data.SqlClient.SqlParameter("@Opcion", safeOpcion);
                var pObservaciones = new Microsoft.Data.SqlClient.SqlParameter("@Observaciones", (object?)safeObs ?? DBNull.Value);
                var pContacto = new Microsoft.Data.SqlClient.SqlParameter("@Contacto", (object?)safeContacto ?? DBNull.Value);
                var pViaSeg = new Microsoft.Data.SqlClient.SqlParameter("@ViaSeg", request.ViaSeg);
                var pUserId = new Microsoft.Data.SqlClient.SqlParameter("@UserId", userId);
                var pUserName = new Microsoft.Data.SqlClient.SqlParameter("@UserName", safeUserName);
                var pCausasRechazo = new Microsoft.Data.SqlClient.SqlParameter("@CausasRechazoIds", string.IsNullOrEmpty(causasRechazoStr) ? (object)DBNull.Value : causasRechazoStr);

                await _context.Database.ExecuteSqlRawAsync(
                    "EXEC sp_Seguimiento_RegistrarSeguimientoEnvio @CveEnvio, @Opcion, @Observaciones, @Contacto, @ViaSeg, @UserId, @UserName, @CausasRechazoIds",
                    pCveEnvio, pOpcion, pObservaciones, pContacto, pViaSeg, pUserId, pUserName, pCausasRechazo
                );

            } 
            catch (Exception ex) 
            {
                return StatusCode(500, new { error = ex.Message });
            }

            return Ok(new { success = true, message = "Seguimiento guardado exitosamente." });
        }

        public class InactivarBuscadorSolicitudRequest
        {
            public bool DesactivarSolicitud { get; set; } = true;
            public bool InactivarBuscador { get; set; } = true;
            public string? Motivo { get; set; }
        }

        [HttpPost("buscadores/{id}/desactivar-inactivar")]
        public async Task<IActionResult> DesactivarSolicitudEInactivarBuscador(int id, [FromBody] InactivarBuscadorSolicitudRequest request)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            int? loggedInUserId = int.TryParse(userIdClaim, out int uid) ? uid : null;

            try
            {
                var conn = _context.Database.GetDbConnection();
                using var command = conn.CreateCommand();
                command.CommandText = "sp_InactivarBuscadorSolicitud";
                command.CommandType = System.Data.CommandType.StoredProcedure;

                var pId = command.CreateParameter();
                pId.ParameterName = "@CveSolicitante";
                pId.Value = id;
                command.Parameters.Add(pId);

                var pDes = command.CreateParameter();
                pDes.ParameterName = "@DesactivarSolicitud";
                pDes.Value = request.DesactivarSolicitud;
                command.Parameters.Add(pDes);

                var pInac = command.CreateParameter();
                pInac.ParameterName = "@InactivarBuscador";
                pInac.Value = request.InactivarBuscador;
                command.Parameters.Add(pInac);

                var pMot = command.CreateParameter();
                pMot.ParameterName = "@Motivo";
                pMot.Value = (object?)request.Motivo ?? DBNull.Value;
                command.Parameters.Add(pMot);

                var pUser = command.CreateParameter();
                pUser.ParameterName = "@CveUser";
                pUser.Value = (object?)loggedInUserId ?? DBNull.Value;
                command.Parameters.Add(pUser);

                if (conn.State != System.Data.ConnectionState.Open)
                    await _context.Database.OpenConnectionAsync();

                await command.ExecuteNonQueryAsync();
                return Ok(new { success = true, message = "Acción procesada correctamente." });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[sp_InactivarBuscadorSolicitud] Fallback EF Core: {ex.Message}");

                if (request.DesactivarSolicitud)
                {
                    var solicitudesActivas = await _context.Solicitudes
                        .Where(s => s.CveSolicitante == id && (s.Estatus == 1 || s.Estatus == null))
                        .ToListAsync();

                    foreach (var sol in solicitudesActivas)
                    {
                        sol.Estatus = 2; // Cerrada/Inactiva
                        sol.FechaCierre = DateTime.Now;
                        sol.NotasCierre = request.Motivo ?? "Desactivada desde seguimiento de eventos";
                    }
                }

                if (request.InactivarBuscador)
                {
                    var solicitante = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == id);
                    if (solicitante != null)
                    {
                        solicitante.Estatus = "I";
                    }
                }

                await _context.SaveChangesAsync();
                return Ok(new { success = true, message = "Acción procesada correctamente." });
            }
        }

        public class InhabilitarExpedienteRequest
        {
            public string Motivo { get; set; } = string.Empty;
            public string? Observaciones { get; set; }
            public int? CveOrigenAtencion { get; set; } = 4; // 4 = LLAMADA SALIENTE
        }

        public class AperturaExpedienteRequest
        {
            public string Motivo { get; set; } = string.Empty;
            public string? Observaciones { get; set; }
            public int? CveOrigenAtencion { get; set; } = 1; // 1 = PRESENCIAL
            public bool ReactivarSolicitud { get; set; } = true;
            public string? PuestoSol { get; set; }
            public decimal? Salario { get; set; }
        }

        [HttpPost("buscadores/{id}/inhabilitar-expediente")]
        public async Task<IActionResult> InhabilitarExpediente(int id, [FromBody] InhabilitarExpedienteRequest request)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            int? loggedInUserId = int.TryParse(userIdClaim, out int uid) ? uid : null;

            if (string.IsNullOrWhiteSpace(request.Motivo))
            {
                return BadRequest(new { error = "El motivo de inhabilitación es requerido." });
            }

            try
            {
                using var conn = new SqlConnection(_context.Database.GetDbConnection().ConnectionString);
                await conn.OpenAsync();

                // Intento 1: Stored Procedure oficial sp_InhabilitarExpediente
                try
                {
                    var spParams = new DynamicParameters();
                    spParams.Add("@CveSolicitante", id);
                    spParams.Add("@Motivo", request.Motivo.Trim());
                    spParams.Add("@Observaciones", request.Observaciones?.Trim());
                    spParams.Add("@CveOrigenAtencion", request.CveOrigenAtencion ?? 4);
                    spParams.Add("@CveUser", loggedInUserId);
                    spParams.Add("@CveAtencion", dbType: System.Data.DbType.Int32, direction: System.Data.ParameterDirection.Output);

                    await conn.ExecuteAsync("sp_InhabilitarExpediente", spParams, commandType: System.Data.CommandType.StoredProcedure);
                    int cveAtencion = spParams.Get<int>("@CveAtencion");
                    return Ok(new { success = true, message = "Expediente inhabilitado correctamente. Se concluyó el seguimiento.", cveAtencion });
                }
                catch (Exception spEx)
                {
                    Console.WriteLine($"[sp_InhabilitarExpediente] Fallback a SPs existentes: {spEx.Message}");
                }

                // Fallback: Actualizar Solicitante (Estatus = 'I', StatusAlta = 0 ya que StatusAlta es INT)
                await conn.ExecuteAsync(
                    "UPDATE dbo.Solicitante SET Estatus = 'I', StatusAlta = 0 WHERE CveSolicitante = @Id",
                    new { Id = id }
                );

                // Cerrar solicitudes activas
                string textoObs = $"[INHABILITACIÓN DE EXPEDIENTE - NO DESEA SEGUIMIENTO]: {request.Motivo.Trim()}" + 
                                  (!string.IsNullOrWhiteSpace(request.Observaciones) ? $" | {request.Observaciones.Trim()}" : "");

                await conn.ExecuteAsync(
                    "UPDATE dbo.Solicitudes SET Estatus = 2, FechaCierre = GETDATE(), NotasCierre = @Obs WHERE CveSolicitante = @Id AND (Estatus = 1 OR Estatus IS NULL)",
                    new { Id = id, Obs = textoObs }
                );

                // Cancelar citas pendientes
                await conn.ExecuteAsync(
                    "UPDATE dbo.AtencionSolicitante SET CveEstatusCita = 3 WHERE CveSolicitante = @Id AND CveEstatusCita IN (1, 4)",
                    new { Id = id }
                );

                // Registrar en AtencionSolicitante como atención libre
                var unOp = await conn.ExecuteScalarAsync<int?>("SELECT CveUnOperativa FROM dbo.Users WHERE CveUser = @UsuarioId", new { UsuarioId = loggedInUserId });
                int cveUnOperativa = unOp ?? 1;

                int atencionId = 0;
                try
                {
                    var citaParams = new DynamicParameters();
                    citaParams.Add("@CveSolicitante", id);
                    citaParams.Add("@CveHorario", 1);
                    citaParams.Add("@Fecha", DateTime.Today);
                    citaParams.Add("@CveOrigenAtencion", request.CveOrigenAtencion ?? 4);
                    citaParams.Add("@CveEstatusCita", 3); // Cancelada / Inhabilitada
                    citaParams.Add("@CveUnOperativa", cveUnOperativa);
                    citaParams.Add("@CveUser", loggedInUserId);
                    citaParams.Add("@CveTipoCita", 10); // Call Center / Consejería
                    citaParams.Add("@ChkEvento", 0);
                    citaParams.Add("@CveEvento", (object?)null);
                    citaParams.Add("@Observaciones", textoObs);
                    citaParams.Add("@CveUserCanalizo", (object?)null);
                    citaParams.Add("@CveAtencion", dbType: System.Data.DbType.Int32, direction: System.Data.ParameterDirection.Output);

                    await conn.ExecuteAsync("sp_CrearCita", citaParams, commandType: System.Data.CommandType.StoredProcedure);
                    atencionId = citaParams.Get<int>("@CveAtencion");
                }
                catch (Exception citaEx)
                {
                    Console.WriteLine($"[sp_CrearCita fallback]: {citaEx.Message}");
                }

                return Ok(new { success = true, message = "Expediente inhabilitado correctamente. Se concluyó el seguimiento.", cveAtencion = atencionId });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = $"Error al inhabilitar expediente: {ex.Message}" });
            }
        }

        [HttpPost("buscadores/{id}/apertura-expediente")]
        public async Task<IActionResult> AperturaExpediente(int id, [FromBody] AperturaExpedienteRequest request)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            int? loggedInUserId = int.TryParse(userIdClaim, out int uid) ? uid : null;

            if (string.IsNullOrWhiteSpace(request.Motivo))
            {
                return BadRequest(new { error = "El motivo de apertura de expediente es requerido." });
            }

            try
            {
                using var conn = new SqlConnection(_context.Database.GetDbConnection().ConnectionString);
                await conn.OpenAsync();

                // Intento 1: Stored Procedure oficial sp_AperturaExpediente
                try
                {
                    var spParams = new DynamicParameters();
                    spParams.Add("@CveSolicitante", id);
                    spParams.Add("@Motivo", request.Motivo.Trim());
                    spParams.Add("@Observaciones", request.Observaciones?.Trim());
                    spParams.Add("@CveOrigenAtencion", request.CveOrigenAtencion ?? 1);
                    spParams.Add("@CveUser", loggedInUserId);
                    spParams.Add("@ReactivarSolicitud", request.ReactivarSolicitud);
                    spParams.Add("@PuestoSol", request.PuestoSol?.Trim());
                    spParams.Add("@Salario", request.Salario);
                    spParams.Add("@CveAtencion", dbType: System.Data.DbType.Int32, direction: System.Data.ParameterDirection.Output);

                    await conn.ExecuteAsync("sp_AperturaExpediente", spParams, commandType: System.Data.CommandType.StoredProcedure);
                    int cveAtencion = spParams.Get<int>("@CveAtencion");
                    return Ok(new { success = true, message = "Apertura de expediente realizada con éxito. El candidato se encuentra activo nuevamente.", cveAtencion });
                }
                catch (Exception spEx)
                {
                    Console.WriteLine($"[sp_AperturaExpediente] Fallback a SPs existentes: {spEx.Message}");
                }

                // Fallback: Reactivar Solicitante (Estatus = 'A', StatusAlta = 1 ya que StatusAlta es INT)
                await conn.ExecuteAsync(
                    "UPDATE dbo.Solicitante SET Estatus = 'A', StatusAlta = 1 WHERE CveSolicitante = @Id",
                    new { Id = id }
                );

                // Reactivar o Crear Solicitud Activa
                if (request.ReactivarSolicitud)
                {
                    var lastSolId = await conn.ExecuteScalarAsync<int?>(
                        "SELECT TOP 1 CveSolicitud FROM dbo.Solicitudes WHERE CveSolicitante = @Id ORDER BY CveSolicitud DESC",
                        new { Id = id }
                    );

                    if (lastSolId.HasValue && lastSolId.Value > 0)
                    {
                        await conn.ExecuteAsync(
                            @"UPDATE dbo.Solicitudes 
                              SET Estatus = 1, FechaSolicitud = GETDATE(), FechaCierre = NULL, NotasCierre = NULL,
                                  PuestoSol = COALESCE(NULLIF(@Puesto, ''), PuestoSol),
                                  Salario = CASE WHEN @Salario > 0 THEN @Salario ELSE Salario END
                              WHERE CveSolicitante = @Id AND CveSolicitud = @SolId",
                            new { Puesto = request.PuestoSol, Salario = request.Salario ?? 0, Id = id, SolId = lastSolId.Value }
                        );
                    }
                    else
                    {
                        await conn.ExecuteAsync(
                            @"INSERT INTO dbo.Solicitudes (CveSolicitante, FechaSolicitud, FechaRegistro, PuestoSol, Salario, Estatus)
                              VALUES (@Id, GETDATE(), GETDATE(), @Puesto, @Salario, 1)",
                            new { Id = id, Puesto = !string.IsNullOrWhiteSpace(request.PuestoSol) ? request.PuestoSol.Trim() : "Búsqueda General de Empleo", Salario = request.Salario ?? 0 }
                        );
                    }
                }

                // Registrar Atención en AtencionSolicitante
                string textoObs = $"[APERTURA DE EXPEDIENTE / REACTIVACIÓN DE SERVICIO]: {request.Motivo.Trim()}" +
                                  (!string.IsNullOrWhiteSpace(request.Observaciones) ? $" | {request.Observaciones.Trim()}" : "");

                var unOp = await conn.ExecuteScalarAsync<int?>("SELECT CveUnOperativa FROM dbo.Users WHERE CveUser = @UsuarioId", new { UsuarioId = loggedInUserId });
                int cveUnOperativa = unOp ?? 1;

                var citaParams = new DynamicParameters();
                citaParams.Add("@CveSolicitante", id);
                citaParams.Add("@CveHorario", 1);
                citaParams.Add("@Fecha", DateTime.Today);
                citaParams.Add("@CveOrigenAtencion", request.CveOrigenAtencion ?? 1);
                citaParams.Add("@CveEstatusCita", 2); // Atendida
                citaParams.Add("@CveUnOperativa", cveUnOperativa);
                citaParams.Add("@CveUser", loggedInUserId);
                citaParams.Add("@CveTipoCita", 1); // Consejería / Apertura
                citaParams.Add("@ChkEvento", 0);
                citaParams.Add("@CveEvento", (object?)null);
                citaParams.Add("@Observaciones", textoObs);
                citaParams.Add("@CveUserCanalizo", (object?)null);
                citaParams.Add("@CveAtencion", dbType: System.Data.DbType.Int32, direction: System.Data.ParameterDirection.Output);

                await conn.ExecuteAsync("sp_CrearCita", citaParams, commandType: System.Data.CommandType.StoredProcedure);
                int atencionId = citaParams.Get<int>("@CveAtencion");

                return Ok(new { success = true, message = "Apertura de expediente realizada con éxito. El candidato se encuentra activo nuevamente.", cveAtencion = atencionId });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = $"Error al realizar apertura de expediente: {ex.Message}" });
            }
        }

        public static string GetEscolaridadNombre(int? cveEscolaridad, Dictionary<int, string>? map = null)
        {
            if (cveEscolaridad.HasValue && map != null && map.TryGetValue(cveEscolaridad.Value, out var val) && !string.IsNullOrWhiteSpace(val))
            {
                return val;
            }

            return cveEscolaridad switch
            {
                1 => "Sabe Leer y Escribir",
                2 => "Primaria",
                3 => "Secundaria",
                4 => "Preparatoria / Bachillerato",
                5 => "Carrera Técnica",
                6 => "Licenciatura / Profesional",
                7 => "Maestría",
                8 => "Doctorado",
                _ => "Primaria / Secundaria"
            };
        }

        public class UpdateCitaRequest
        {
            public DateTime Fecha { get; set; }
            public int CveTipoCita { get; set; }
            public int? CveOrigenAtencion { get; set; }
            public int? CveEstatusCita { get; set; }
            public int? CveUser { get; set; }
            public int? CveUnOperativa { get; set; }
        }

        public class UpdateObservacionRequest
        {
            public string Observacion { get; set; } = "";
        }

        public class TalonCanalizacionDto
        {
            public int CveEnvio { get; set; }
            public string? CandidatoNombre { get; set; }
            public string? Puesto { get; set; }
            public string? Folio { get; set; }
            public string? EmpresaNombre { get; set; }
            public string? EmpresaDireccion { get; set; }
            public string? EmpresaTelefono { get; set; }
            public string? EmpresaEmail { get; set; }
            public string? UnidadEnlace { get; set; }
            public string? UnidadDireccion { get; set; }
            public string? UnidadTelefono { get; set; }
            public string? DireccionHojaEnvio { get; set; }
            public string? ConsejeroNombre { get; set; }
        }
    }
}
