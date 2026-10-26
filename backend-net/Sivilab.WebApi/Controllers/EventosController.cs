using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.IO;
using System.Data;
using Microsoft.Data.SqlClient;
using OfficeOpenXml;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    public class VacanteDisponibleDto 
    {
        public int CveVacante { get; set; }
        public string? NoVacante { get; set; }
        public string? PuestoOfrecido { get; set; }
        public DateTime? Fecha { get; set; }
        public decimal? Salario { get; set; }
        public int? NoPlazas { get; set; }
        public int? Estatus { get; set; }
        public DateTime? Vigencia { get; set; }
        public int? CveEmpresa { get; set; }
        public string? EmpresaNombre { get; set; }
    }

    public class EventoOfertasPayload
    {
        public List<int> CveVacantes { get; set; } = new List<int>();
    }

    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class EventosController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly IWebHostEnvironment _env;

        public EventosController(SivilabDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        // GET: api/eventos
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Evento>>> GetEventos([FromQuery] bool soloVigentes = false)
        {
            var canView = await HasTaskPermission("CONSULTA_EVENTOS");
            var canRegister = await HasTaskPermission("REGISTRO_EVENTOS");
            var canInscribe = await HasTaskPermission("INSCRIPCION_EVENTOS");

            if (!canView && !canRegister && !canInscribe)
                return Forbid();

            var query = _context.Eventos.Where(e => e.CveEstatus != 2);
            
            if (soloVigentes)
            {
                query = query.Where(e => e.Vigente == true);
            }

            var eventos = await query
                .OrderByDescending(e => e.FechaEvento)
                .ToListAsync();

            foreach(var e in eventos)
            {
                DecodeImagenUrl(e);
            }
            return eventos;
        }

        // GET: api/eventos/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Evento>> GetEvento(int id)
        {
            var evento = await _context.Eventos.FindAsync(id);

            if (evento == null)
            {
                return NotFound();
            }

            DecodeImagenUrl(evento);

            return evento;
        }

        // POST: api/eventos
        [HttpPost]
        public async Task<ActionResult<Evento>> CreateEvento(Evento evento)
        {
            // Validar permiso de REGISTRO_EVENTOS
            if (!await HasTaskPermission("REGISTRO_EVENTOS"))
                return Forbid();

            evento.FechaRegistro = DateTime.Now;
            evento.CveEstatus = 1; // 1 = Activo
            evento.CveUser = GetCurrentUserId();
            evento.CveUserUltimaModificacion = GetCurrentUserId();

            EncodeImagenUrl(evento);

            _context.Eventos.Add(evento);
            await _context.SaveChangesAsync();

            DecodeImagenUrl(evento);

            return CreatedAtAction(nameof(GetEvento), new { id = evento.CveEvento }, evento);
        }

        // PUT: api/eventos/5
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateEvento(int id, Evento evento)
        {
            if (id != evento.CveEvento)
                return BadRequest();

            // Validar permiso de REGISTRO_EVENTOS
            if (!await HasTaskPermission("REGISTRO_EVENTOS"))
                return Forbid();

            var currentEvento = await _context.Eventos.FindAsync(id);
            if (currentEvento == null) return NotFound();

            currentEvento.Descripcion = evento.Descripcion;
            currentEvento.FechaEvento = evento.FechaEvento;
            currentEvento.CveUnOperativa = evento.CveUnOperativa;
            currentEvento.CveUserUltimaModificacion = GetCurrentUserId();

            // Handle encoding ImagenUrl into Observaciones
            currentEvento.ImagenUrl = evento.ImagenUrl;
            EncodeImagenUrl(currentEvento);

            await _context.SaveChangesAsync();

            DecodeImagenUrl(currentEvento);

            return Ok(currentEvento);
        }

        // POST: api/eventos/5/inscribir-buscador
        [HttpPost("{id}/inscribir-buscador")]
        public async Task<IActionResult> InscribirBuscador(int id, [FromBody] int cveSolicitante)
        {
            // Validar permiso de INSCRIPCION_EVENTOS
            if (!await HasTaskPermission("INSCRIPCION_EVENTOS"))
                return Forbid();

            var evento = await _context.Eventos.FindAsync(id);
            if (evento == null) return NotFound("El evento no existe.");

            // Validar cita activa del buscador
            var hasActiveCita = await _context.CitasSolicitante
                .AnyAsync(c => c.CveSolicitante == cveSolicitante && c.CveEstatus == 1); // Asumiendo que Estatus 1 es Activa

            if (!hasActiveCita)
            {
                return BadRequest("El buscador debe tener una cita en estatus Activa para poder ser inscrito al evento.");
            }

            // Validar que no esté ya inscrito
            var alreadyRegistered = await _context.EventoDetallesSolicitante
                .AnyAsync(e => e.CveEvento == id && e.CveSolicitante == cveSolicitante);
            
            if (alreadyRegistered)
                return BadRequest("El buscador ya está inscrito en este evento.");

            var inscripcion = new EventoDetalleSolicitante
            {
                CveEvento = id,
                CveSolicitante = cveSolicitante,
                CveUser = GetCurrentUserId(),
                Fecha = DateTime.Today,
                Hora = DateTime.Now.ToString("HH:mm")
            };

            _context.EventoDetallesSolicitante.Add(inscripcion);
            await _context.SaveChangesAsync();

            return Ok(inscripcion);
        }

        // POST: api/eventos/5/inscribir-ofertas
        [HttpPost("{id}/inscribir-ofertas")]
        public async Task<IActionResult> InscribirOfertas(int id, [FromBody] List<int> idsVacantes)
        {
            if (!await HasTaskPermission("INSCRIPCION_EVENTOS"))
                return Forbid();

            var dt = new System.Data.DataTable();
            dt.Columns.Add("CveEvento", typeof(int));
            dt.Columns.Add("CveVacante", typeof(int));
            dt.Columns.Add("CveUser", typeof(int));
            dt.Columns.Add("CveUserUltimaModificacion", typeof(int));

            int currentUserId = GetCurrentUserId();

            foreach (var cveVacante in idsVacantes)
            {
                dt.Rows.Add(id, cveVacante, currentUserId, currentUserId);
            }

            using (var connection = _context.Database.GetDbConnection())
            {
                await connection.OpenAsync();
                using (var command = connection.CreateCommand())
                {
                    command.CommandText = "SP_SaveEventoOfertas";
                    command.CommandType = System.Data.CommandType.StoredProcedure;

                    var param = command.CreateParameter() as Microsoft.Data.SqlClient.SqlParameter;
                    if (param != null)
                    {
                        param.ParameterName = "@ListEventoOfertas";
                        param.SqlDbType = System.Data.SqlDbType.Structured;
                        param.TypeName = "ListEventoOfertas";
                        param.Value = dt;
                        command.Parameters.Add(param);
                    }
                    
                    var paramEvento = command.CreateParameter() as Microsoft.Data.SqlClient.SqlParameter;
                    if (paramEvento != null)
                    {
                        paramEvento.ParameterName = "@CveEvento";
                        paramEvento.SqlDbType = System.Data.SqlDbType.Int;
                        paramEvento.Value = id;
                        command.Parameters.Add(paramEvento);
                    }

                    await command.ExecuteNonQueryAsync();
                }
            }

            return Ok(new { message = "Ofertas inscritas exitosamente." });
        }

        // GET: api/eventos/5/inscritos-buscadores
        [HttpGet("{id}/inscritos-buscadores")]
        public async Task<IActionResult> GetInscritosBuscadores(int id)
        {
            if (!await HasTaskPermission("INSCRIPCION_EVENTOS"))
                return Forbid();

            var query = from d in _context.EventoDetallesSolicitante
                        join s in _context.Solicitantes on d.CveSolicitante equals s.CveSolicitante
                        where d.CveEvento == id
                        select new
                        {
                            d.CveEventoDetalleSolicitante,
                            s.CveSolicitante,
                            s.Nombre,
                            s.Paterno,
                            s.Materno,
                            s.Curp,
                            d.Fecha,
                            d.Hora
                        };

            var list = await query.ToListAsync();
            return Ok(list);
        }

        // GET: api/eventos/5/inscritos-ofertas
        [HttpGet("{id}/inscritos-ofertas")]
        public async Task<IActionResult> GetInscritosOfertas(int id)
        {
            var canView = await HasTaskPermission("CONSULTA_EVENTOS");
            var canRegister = await HasTaskPermission("REGISTRO_EVENTOS");
            if (!canView && !canRegister) return Forbid();

            var query = from d in _context.EventoDetallesOferta
                        join v in _context.Vacantes on d.CveVacante equals v.CveVacante
                        join e in _context.Empresas on v.CveEmpresa equals e.CveEmpresa
                        where d.CveEvento == id
                        select new
                        {
                            d.DetalleEventoOferta,
                            v.CveVacante,
                            Titulo = v.PuestoOfrecido,
                            EmpresaNombre = e.Nombre
                        };
            var inscritas = await query.ToListAsync();
            return Ok(inscritas);
        }

        // GET: api/eventos/{id}/ofertas-disponibles
        [HttpGet("{id}/ofertas-disponibles")]
        public async Task<IActionResult> GetOfertasDisponibles(int id)
        {
            var canView = await HasTaskPermission("CONSULTA_EVENTOS");
            var canRegister = await HasTaskPermission("REGISTRO_EVENTOS");
            var canInscribe = await HasTaskPermission("INSCRIPCION_EVENTOS");

            if (!canView && !canRegister && !canInscribe)
                return Forbid();

            var assignedVacanteIds = await _context.EventoDetallesOferta
                .Where(e => e.CveEvento == id)
                .Select(e => e.CveVacante)
                .ToListAsync();

            var vacantes = new List<VacanteDisponibleDto>();

            using (var connection = _context.Database.GetDbConnection())
            {
                await connection.OpenAsync();
                using (var command = connection.CreateCommand())
                {
                    command.CommandText = "SP_VacantesVigentes_ParaEventos";
                    command.CommandType = System.Data.CommandType.StoredProcedure;

                    using (var reader = await command.ExecuteReaderAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            int cveVacante = reader.GetInt32(reader.GetOrdinal("CveVacante"));
                            
                            // Excluir vacantes ya asignadas
                            if (assignedVacanteIds.Contains(cveVacante)) continue;

                            vacantes.Add(new VacanteDisponibleDto
                            {
                                CveVacante = cveVacante,
                                NoVacante = reader.IsDBNull(reader.GetOrdinal("NoVacante")) ? null : reader.GetString(reader.GetOrdinal("NoVacante")),
                                PuestoOfrecido = reader.IsDBNull(reader.GetOrdinal("PuestoOfrecido")) ? null : reader.GetString(reader.GetOrdinal("PuestoOfrecido")),
                                Fecha = reader.IsDBNull(reader.GetOrdinal("Fecha")) ? (DateTime?)null : reader.GetDateTime(reader.GetOrdinal("Fecha")),
                                Salario = reader.IsDBNull(reader.GetOrdinal("Salario")) ? (decimal?)null : reader.GetDecimal(reader.GetOrdinal("Salario")),
                                NoPlazas = reader.IsDBNull(reader.GetOrdinal("NoPlazas")) ? (int?)null : reader.GetInt32(reader.GetOrdinal("NoPlazas")),
                                Estatus = reader.IsDBNull(reader.GetOrdinal("Estatus")) ? (int?)null : reader.GetInt32(reader.GetOrdinal("Estatus")),
                                Vigencia = reader.IsDBNull(reader.GetOrdinal("Vigencia")) ? (DateTime?)null : reader.GetDateTime(reader.GetOrdinal("Vigencia")),
                                CveEmpresa = reader.IsDBNull(reader.GetOrdinal("CveEmpresa")) ? (int?)null : reader.GetInt32(reader.GetOrdinal("CveEmpresa")),
                                EmpresaNombre = reader.IsDBNull(reader.GetOrdinal("EmpresaNombre")) ? null : reader.GetString(reader.GetOrdinal("EmpresaNombre"))
                            });
                        }
                    }
                }
            }

            return Ok(vacantes);
        }

        // GET: api/eventos/{id}/reporte-excel
        [HttpGet("{id}/reporte-excel")]
        public async Task<IActionResult> DownloadReporteEvento(int id)
        {
            try 
            {
                var canView = await HasTaskPermission("CONSULTA_EVENTOS");
                if (!canView) return Forbid();

                var evento = await _context.Eventos.FindAsync(id);
                if (evento == null) return NotFound("Evento no encontrado");

                // Inscritos Buscadores
                var buscadores = await (from d in _context.EventoDetallesSolicitante
                                       join s in _context.Solicitantes on d.CveSolicitante equals s.CveSolicitante
                                       from a in _context.AtencionesSolicitante.Where(x => x.CveAtencion == d.CveAtencion).DefaultIfEmpty()
                                       from cat in _context.CatEstatusCitas.Where(x => x.CveEstatusCita == a.CveEstatusCita).DefaultIfEmpty()
                                       where d.CveEvento == id
                                       select new { 
                                           s.CveSolicitante, 
                                           NombreCompleto = s.Nombre + " " + s.Paterno + " " + s.Materno,
                                           s.Curp,
                                           FechaInscripcion = d.Fecha,
                                           EstatusEvento = cat != null ? cat.Descripcion : "Inscrito"
                                       }).ToListAsync();

                var cveSolicitantes = buscadores.Select(b => b.CveSolicitante).ToList();

                var enviosDict = new Dictionary<int, (string Estatus, DateTime? FechaCol, string Consejero)>();
                
                if (cveSolicitantes.Any())
                {
                    var enviosDetail = await (from e in _context.EnvioSeguimientos
                                              where e.CveSolicitante.HasValue && cveSolicitantes.Contains(e.CveSolicitante.Value)
                                              select new {
                                                  CveSolicitante = e.CveSolicitante,
                                                  e.Status,
                                                  e.FechaCol,
                                                  ConsejeroEnvio = e.CveConsejeroEnvio ?? ""
                                              }).ToListAsync();

                    enviosDict = enviosDetail
                        .GroupBy(e => e.CveSolicitante!.Value)
                        .ToDictionary(
                            g => g.Key,
                            g => {
                                var colocado = g.FirstOrDefault(x => x.Status == 4);
                                if (colocado != null) return (Estatus: "Colocado", FechaCol: colocado.FechaCol, Consejero: colocado.ConsejeroEnvio);
                                
                                var rechazado = g.FirstOrDefault(x => x.Status == 3);
                                if (rechazado != null) return (Estatus: "Rechazado", FechaCol: (DateTime?)null, Consejero: rechazado.ConsejeroEnvio);
                                
                                var proceso = g.FirstOrDefault(x => x.Status == 2);
                                if (proceso != null) return (Estatus: "En Proceso", FechaCol: (DateTime?)null, Consejero: proceso.ConsejeroEnvio);

                                return (Estatus: "Sin Postulación", FechaCol: (DateTime?)null, Consejero: "");
                            });
                }

                // Ofertas
                var ofertas = await (from d in _context.EventoDetallesOferta
                                     join v in _context.Vacantes on d.CveVacante equals v.CveVacante
                                     from emp in _context.Empresas.Where(x => x.CveEmpresa == v.CveEmpresa).DefaultIfEmpty()
                                     where d.CveEvento == id
                                     select new {
                                         v.CveVacante,
                                         v.NoVacante,
                                         v.PuestoOfrecido,
                                         EmpresaNombre = emp != null ? emp.Nombre : "Sin Empresa"
                                     }).ToListAsync();

                ExcelPackage.LicenseContext = LicenseContext.NonCommercial;
                using var package = new ExcelPackage();

                // Pestaña Buscadores
                var wsBuscadores = package.Workbook.Worksheets.Add("Buscadores Inscritos");
                wsBuscadores.Cells[1, 1].Value = "ID";
                wsBuscadores.Cells[1, 2].Value = "Nombre Completo";
                wsBuscadores.Cells[1, 3].Value = "CURP";
                wsBuscadores.Cells[1, 4].Value = "Fecha Inscripción";
                wsBuscadores.Cells[1, 5].Value = "Estatus Evento";
                wsBuscadores.Cells[1, 6].Value = "Estatus Postulación";
                wsBuscadores.Cells[1, 7].Value = "Fecha Colocación";
                wsBuscadores.Cells[1, 8].Value = "Consejero Postuló";

                int row = 2;
                foreach(var b in buscadores)
                {
                    wsBuscadores.Cells[row, 1].Value = b.CveSolicitante;
                    wsBuscadores.Cells[row, 2].Value = b.NombreCompleto;
                    wsBuscadores.Cells[row, 3].Value = b.Curp;
                    wsBuscadores.Cells[row, 4].Value = b.FechaInscripcion?.ToString("dd/MM/yyyy");
                    wsBuscadores.Cells[row, 5].Value = b.EstatusEvento;

                    string estatusPost = "Sin Postulación";
                    string fechaCol = "";
                    string consejero = "";

                    if (enviosDict.TryGetValue(b.CveSolicitante, out var ev))
                    {
                        estatusPost = ev.Estatus;
                        fechaCol = ev.FechaCol?.ToString("dd/MM/yyyy") ?? "";
                        consejero = ev.Consejero;
                    }
                    
                    wsBuscadores.Cells[row, 6].Value = estatusPost;
                    wsBuscadores.Cells[row, 7].Value = fechaCol;
                    wsBuscadores.Cells[row, 8].Value = consejero;
                    
                    row++;
                }
                wsBuscadores.Cells.AutoFitColumns();

                // Pestaña Ofertas
                var wsOfertas = package.Workbook.Worksheets.Add("Ofertas (Vacantes)");
                wsOfertas.Cells[1, 1].Value = "ID Vacante";
                wsOfertas.Cells[1, 2].Value = "No. Vacante";
                wsOfertas.Cells[1, 3].Value = "Puesto";
                wsOfertas.Cells[1, 4].Value = "Empresa";

                int rowO = 2;
                foreach(var o in ofertas)
                {
                    wsOfertas.Cells[rowO, 1].Value = o.CveVacante;
                    wsOfertas.Cells[rowO, 2].Value = o.NoVacante;
                    wsOfertas.Cells[rowO, 3].Value = o.PuestoOfrecido;
                    wsOfertas.Cells[rowO, 4].Value = o.EmpresaNombre;
                    rowO++;
                }
                wsOfertas.Cells.AutoFitColumns();

                var stream = new MemoryStream();
                package.SaveAs(stream);
                stream.Position = 0;

                string excelName = $"Reporte_Evento_{id}_{DateTime.Now:yyyyMMdd}.xlsx";
                return File(stream, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excelName);
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.ToString());
            }
        }

        // GET: api/eventos/reporte-excel
        [HttpGet("reporte-excel")]
        public async Task<IActionResult> DownloadReporteGlobal([FromQuery] DateTime? fechaInicio, [FromQuery] DateTime? fechaFin)
        {
            var canView = await HasTaskPermission("CONSULTA_EVENTOS");
            if (!canView) return Forbid();

            var queryEventos = _context.Eventos.Where(e => e.CveEstatus != 2);
            
            if (fechaInicio.HasValue)
                queryEventos = queryEventos.Where(e => e.FechaEvento >= fechaInicio.Value);
                
            if (fechaFin.HasValue)
                queryEventos = queryEventos.Where(e => e.FechaEvento <= fechaFin.Value);

            var eventos = await queryEventos.ToListAsync();
            var eventoIds = eventos.Select(e => e.CveEvento).ToList();

            var buscadores = await (from d in _context.EventoDetallesSolicitante
                                   join s in _context.Solicitantes on d.CveSolicitante equals s.CveSolicitante
                                   where eventoIds.Contains(d.CveEvento)
                                   select new { 
                                       d.CveEvento,
                                       s.CveSolicitante, 
                                       NombreCompleto = s.Nombre + " " + s.Paterno + " " + s.Materno,
                                       s.Curp
                                   }).ToListAsync();

            var cveSolicitantes = buscadores.Select(b => b.CveSolicitante).Distinct().ToList();

            var envios = await _context.EnvioSeguimientos
                .Where(e => e.CveSolicitante.HasValue && cveSolicitantes.Contains(e.CveSolicitante.Value))
                .GroupBy(e => e.CveSolicitante!.Value)
                .Select(g => new {
                    CveSolicitante = g.Key,
                    Colocado = g.Any(x => x.Status == 4),
                    Rechazado = g.Any(x => x.Status == 3),
                    EnProceso = g.Any(x => x.Status == 2)
                }).ToListAsync();

            var enviosDict = envios.ToDictionary(e => e.CveSolicitante);

            ExcelPackage.LicenseContext = LicenseContext.NonCommercial;
            using var package = new ExcelPackage();
            var ws = package.Workbook.Worksheets.Add("Resumen Eventos");

            ws.Cells[1, 1].Value = "ID Evento";
            ws.Cells[1, 2].Value = "Nombre Evento";
            ws.Cells[1, 3].Value = "Fecha";
            ws.Cells[1, 4].Value = "Total Inscritos";
            ws.Cells[1, 5].Value = "Total Colocados";
            ws.Cells[1, 6].Value = "Total Rechazados";
            ws.Cells[1, 7].Value = "Total En Proceso";
            ws.Cells[1, 8].Value = "Total Ofertas Vinculadas";

            var ofertasStats = await _context.EventoDetallesOferta
                .Where(e => eventoIds.Contains(e.CveEvento))
                .GroupBy(e => e.CveEvento)
                .Select(g => new { CveEvento = g.Key, Count = g.Count() })
                .ToDictionaryAsync(g => g.CveEvento, g => g.Count);

            int row = 2;
            foreach(var evt in eventos)
            {
                var evtBuscadores = buscadores.Where(b => b.CveEvento == evt.CveEvento).ToList();
                int colocados = 0;
                int rechazados = 0;
                int enProceso = 0;

                foreach (var b in evtBuscadores)
                {
                    if (enviosDict.TryGetValue(b.CveSolicitante, out var ev))
                    {
                        if (ev.Colocado) colocados++;
                        else if (ev.Rechazado) rechazados++;
                        else if (ev.EnProceso) enProceso++;
                    }
                }

                ws.Cells[row, 1].Value = evt.CveEvento;
                ws.Cells[row, 2].Value = evt.Descripcion;
                ws.Cells[row, 3].Value = evt.FechaEvento?.ToString("dd/MM/yyyy");
                ws.Cells[row, 4].Value = evtBuscadores.Count;
                ws.Cells[row, 5].Value = colocados;
                ws.Cells[row, 6].Value = rechazados;
                ws.Cells[row, 7].Value = enProceso;
                ws.Cells[row, 8].Value = ofertasStats.ContainsKey(evt.CveEvento) ? ofertasStats[evt.CveEvento] : 0;
                
                row++;
            }
            ws.Cells.AutoFitColumns();

            var stream = new MemoryStream();
            package.SaveAs(stream);
            stream.Position = 0;

            string excelName = $"Reporte_Eventos_Global_{DateTime.Now:yyyyMMdd}.xlsx";
            return File(stream, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excelName);
        }

        // POST: api/eventos/upload-imagen
        [HttpPost("upload-imagen")]
        public async Task<IActionResult> UploadImagen(IFormFile file)
        {
            if (!await HasTaskPermission("REGISTRO_EVENTOS"))
                return Forbid();

            if (file == null || file.Length == 0)
                return BadRequest("No se proporcionó ningún archivo.");

            var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            
            if (!allowedExtensions.Contains(extension))
                return BadRequest("Extensión de archivo no permitida. Solo imágenes.");

            var uploadsFolder = Path.Combine(_env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"), "uploads", "eventos");
            if (!Directory.Exists(uploadsFolder))
                Directory.CreateDirectory(uploadsFolder);

            var uniqueFileName = Guid.NewGuid().ToString() + extension;
            var filePath = Path.Combine(uploadsFolder, uniqueFileName);

            using (var fileStream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(fileStream);
            }

            var fileUrl = $"/uploads/eventos/{uniqueFileName}";
            return Ok(new { url = fileUrl });
        }

        // DELETE: api/eventos/5/inscripcion-buscador/123
        [HttpDelete("{id}/inscripcion-buscador/{cveSolicitante}")]
        public async Task<IActionResult> EliminarInscripcionBuscador(int id, int cveSolicitante)
        {
            if (!await HasTaskPermission("INSCRIPCION_EVENTOS"))
                return Forbid();

            var inscripcion = await _context.EventoDetallesSolicitante
                .FirstOrDefaultAsync(e => e.CveEvento == id && e.CveSolicitante == cveSolicitante);

            if (inscripcion == null) return NotFound();

            _context.EventoDetallesSolicitante.Remove(inscripcion);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/eventos/5/inscripcion-oferta/123
        [HttpDelete("{id}/inscripcion-oferta/{cveVacante}")]
        public async Task<IActionResult> EliminarInscripcionOferta(int id, int cveVacante)
        {
            if (!await HasTaskPermission("INSCRIPCION_EVENTOS"))
                return Forbid();

            var inscripcion = await _context.EventoDetallesOferta
                .FirstOrDefaultAsync(e => e.CveEvento == id && e.CveVacante == cveVacante);

            if (inscripcion == null) return NotFound();

            _context.EventoDetallesOferta.Remove(inscripcion);
            await _context.SaveChangesAsync();

            return NoContent();
        }


        // Helpers to encode/decode ImagenUrl into Observaciones
        private void DecodeImagenUrl(Evento evento)
        {
            if (evento.Observaciones != null && evento.Observaciones.Contains("[IMG:"))
            {
                var start = evento.Observaciones.IndexOf("[IMG:") + 5;
                var end = evento.Observaciones.IndexOf("]", start);
                if (end > start)
                {
                    evento.ImagenUrl = evento.Observaciones.Substring(start, end - start);
                }
                var prefix = evento.Observaciones.Substring(0, start - 5);
                var suffix = evento.Observaciones.Substring(end + 1);
                evento.Observaciones = (prefix + suffix).Trim();
            }
        }

        private void EncodeImagenUrl(Evento evento)
        {
            if (evento.Observaciones != null && evento.Observaciones.Contains("[IMG:"))
            {
                var start = evento.Observaciones.IndexOf("[IMG:");
                var end = evento.Observaciones.IndexOf("]", start);
                if (end > start)
                {
                    var prefix = evento.Observaciones.Substring(0, start);
                    var suffix = evento.Observaciones.Substring(end + 1);
                    evento.Observaciones = (prefix + suffix).Trim();
                }
            }

            if (!string.IsNullOrEmpty(evento.ImagenUrl))
            {
                evento.Observaciones = ((evento.Observaciones ?? "").Trim() + $" [IMG:{evento.ImagenUrl}]").Trim();
            }
        }

        // Helper methods para obtener el ID de usuario y validar permisos
        private int GetCurrentUserId()
        {
            var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (int.TryParse(userIdClaim, out int userId))
                return userId;
            return 0;
        }

        private async Task<bool> HasTaskPermission(string taskClave)
        {
            var userId = GetCurrentUserId();
            var roleClaim = User.Claims.FirstOrDefault(c => c.Type == System.Security.Claims.ClaimTypes.Role)?.Value;
            var userTypeClaim = User.Claims.FirstOrDefault(c => c.Type == "UserType")?.Value;
            
            // Administradores y usuarios internos autorizados
            bool isAdmin = string.Equals(roleClaim, "Administrador", StringComparison.OrdinalIgnoreCase)
                        || string.Equals(roleClaim, "ADMINISTRADOR", StringComparison.OrdinalIgnoreCase)
                        || string.Equals(roleClaim, "ADMIN", StringComparison.OrdinalIgnoreCase)
                        || User.IsInRole("Administrador")
                        || User.IsInRole("ADMINISTRADOR")
                        || User.IsInRole("ADMIN");

            if (isAdmin) return true;

            // Consejeros y personal operativo del SNE (INTERNAL)
            bool isInternalStaff = userTypeClaim == "INTERNAL"
                                || roleClaim?.Contains("CONSEJERO", StringComparison.OrdinalIgnoreCase) == true
                                || roleClaim?.Contains("COORDINADOR", StringComparison.OrdinalIgnoreCase) == true
                                || roleClaim?.Contains("APOYO", StringComparison.OrdinalIgnoreCase) == true;

            if (isInternalStaff) return true;

            try
            {
                var tienePermiso = await (from ur in _context.UsuarioRoles
                                    join role in _context.Roles on ur.RoleId equals role.Id
                                    join tr in _context.Database.SqlQueryRaw<int>("SELECT IdRol AS Value FROM RolTareas tr INNER JOIN CatTareas t ON tr.IdTarea = t.IdTarea WHERE t.ClaveUnica = {0}", taskClave)
                                    on role.Id equals tr
                                    where ur.UsuarioId == userId
                                    select ur).AnyAsync();
                                    
                return tienePermiso;
            }
            catch
            {
                return isInternalStaff || isAdmin;
            }
        }
    }
}
