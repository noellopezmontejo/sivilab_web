using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class EmpresasController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly Sivilab.Core.Services.IBueIntegrationService _bueIntegrationService;

        public EmpresasController(SivilabDbContext context, Sivilab.Core.Services.IBueIntegrationService bueIntegrationService)
        {
            _context = context;
            _bueIntegrationService = bueIntegrationService;
        }

        // Requests / DTOs
        public class CreateVacanteRequest
        {
            public string PuestoOfrecido { get; set; } = null!;
            public decimal? CveOcupacion { get; set; }
            public int NoPlazas { get; set; }
            public int? MaxPostulaciones { get; set; }
            public decimal Salario { get; set; }
            public short CveEscolaridadMin { get; set; }
            public short CveEscolaridadMax { get; set; }
            public int CveEstado { get; set; } = 30; // Veracruz default
            public int CveMunicipio { get; set; }
            public string? Habilidades { get; set; }
            public List<string> Modalidades { get; set; } = new List<string>();
            public int? CveEmpresa { get; set; }
            public bool PublicarBUE { get; set; }

            // New fields
            public string? FolioSilap { get; set; }
            public string? TipoVacante { get; set; }
            public string? TipoContrato { get; set; }
            public string? TurnoLaboral { get; set; }
            public string? CausaOrigen { get; set; }
            public string? EdoCivil { get; set; }
            public string? Genero { get; set; }
            public string? LicenciaManejo { get; set; }
            public string? Cartilla { get; set; }
            public int EdadMin { get; set; }
            public int EdadMax { get; set; }
            public string? ConstanciaDocumento { get; set; }
            public string? DocumentoAcredita { get; set; }

            public bool PrestacionesLey { get; set; }
            public bool CapacitacionEntrenamiento { get; set; }
            public bool PosibilidadesPlanta { get; set; }
            public bool PosibilidadesPromocion { get; set; }
            public string? OtrasPrestaciones { get; set; }
            public string? DescribeOferta { get; set; }
            public string? ResumenOferta { get; set; }
            public string? ActividadesRealizar { get; set; }
            public string? Observaciones { get; set; }
            public string? AclaracionesHorario { get; set; }

            public string? SolicitaNombre { get; set; }
            public string? SolicitaPuesto { get; set; }
            public string? EntrevistaNombre { get; set; }
            public string? EntrevistaPuesto { get; set; }
            public string? HorarioEntrevista { get; set; }
            public string? DiasEntrevista { get; set; }

            public string? UbicacionCalleNum { get; set; }
            public string? UbicacionTelefono { get; set; }
            public string? UbicacionCorreo { get; set; }
            public string? ComoEnteroSne { get; set; }
            public List<string> Discapacidades { get; set; } = new List<string>();
            public string? ObservacionDiscapacidad { get; set; }
            public int? CveGrupoAE { get; set; }
            public int? CveTipoAE { get; set; }
            public string? Vigencia { get; set; }
            public int Estatus { get; set; }
            public string? ExperienciaPuesto { get; set; }
            public int? CPUbicacion { get; set; }
            public int? CveLocalidad { get; set; }
            public List<IdiomaItemDto>? Idiomas { get; set; }
            public List<string>? CompetenciasList { get; set; }
            public string? Competencias { get; set; }
            public string? DiasLaboralesTipo { get; set; }
        }

        public class CancelVacanteRequest
        {
            public DateTime? FechaCancelacion { get; set; }
            public string? UsuarioCancelacion { get; set; }
            public string? MotivoCancelacion { get; set; }
        }

        public class ReactivarVacanteRequest
        {
            public string? Usuario { get; set; }
        }

        public class IdiomaItemDto
        {
            public string Idioma { get; set; } = null!;
            public string Nivel { get; set; } = null!;
            public string? Certificacion { get; set; }
            public string? UrlCertificacion { get; set; }
        }

        public class UpdatePostulacionEstatusRequest
        {
            public int CanalizacionId { get; set; }
            public int Status { get; set; }
            public string? Observacion { get; set; }
        }

        public class UpdateVacanteEstatusRequest
        {
            public int Estatus { get; set; }
        }

        [HttpGet("recientes")]
        public async Task<IActionResult> GetRecientes()
        {
            var userTypeClaim = User.FindFirst("UserType")?.Value;
            if (userTypeClaim != "INTERNAL")
            {
                return Unauthorized(new { error = "Solo el personal autorizado puede ver esta lista." });
            }

            // Empresas ordenadas por su vacante más reciente
            var recientes = await _context.Empresas
                .Where(e => e.Vacantes.Any())
                .OrderByDescending(e => e.Vacantes.Max(v => v.Fecha_dt ?? v.Fecha))
                .Take(10)
                .Select(e => new
                {
                    id = e.CveEmpresa,
                    nombre = e.Nombre,
                    rfc = e.RFC,
                    email = e.Email
                })
                .ToListAsync();

            return Ok(recientes);
        }

        [HttpGet("vacantes/{id}")]
        public async Task<IActionResult> GetVacante(int id)
        {
            try
            {
                var vacante = await _context.Vacantes
                    .Include(v => v.Empresa)
                    .Include(v => v.VacanteModalidades)
                    .Include(v => v.Discapacidades)
                    .Include(v => v.IdiomasVacante)
                    .FirstOrDefaultAsync(v => v.CveVacante == id);

                if (vacante == null)
                {
                    return NotFound(new { error = "Vacante no encontrada." });
                }

                string munName = "Coatzacoalcos, Ver.";
                if (vacante.CveMunicipio.HasValue)
                {
                    float munKey = (float)vacante.CveMunicipio.Value;
                    var mun = await _context.CatMunicipios.FirstOrDefaultAsync(m => m.CveMunicipios == munKey);
                    if (mun != null && !string.IsNullOrEmpty(mun.Nombre))
                    {
                        munName = mun.Nombre;
                    }
                }

                return Ok(new
                {
                    id = vacante.CveVacante,
                    noVacante = vacante.NoVacante ?? $"VAC-{vacante.CveVacante}",
                    puestoOfrecido = vacante.PuestoOfrecido,
                    noPlazas = vacante.NoPlazas ?? 1,
                    salario = vacante.Salario ?? 0,
                    cveOcupacion = vacante.CveOcupacion,
                    cveClasificacionOcupacion = vacante.CveOcupacion.HasValue
                        ? await _context.DetalleClasificacionOcupacion
                            .Where(d => d.CveDetalleClasificacion == (int)vacante.CveOcupacion.Value)
                            .Select(d => (int?)d.CveClasificacion)
                            .FirstOrDefaultAsync()
                        : null,
                    cveEscolaridadMin = vacante.CveEscolaridadMin,
                    cveEscolaridadMax = vacante.CveEscolaridadMax,
                    cveEstado = vacante.CveEstado,
                    cveMunicipio = vacante.CveMunicipio,
                    habilidades = vacante.Habilidades,
                    competencias = vacante.Competencias,
                    competenciasList = (vacante.Competencias ?? "").Split(", ").Select(s => s.Trim()).Where(s => !string.IsNullOrEmpty(s)).ToList(),
                    diasLaboralesTipo = vacante.DiasLaboralesTipo,
                    cveEmpresa = vacante.CveEmpresa,
                    ocupacion = new { descripcion = vacante.PuestoOfrecido },
                    municipio = new { nombre = munName },
                    empresa = new
                    {
                        id = vacante.CveEmpresa,
                        nombre = vacante.Empresa?.Nombre ?? "Empresa Confidencial",
                        razonSocial = vacante.Empresa?.Nombre ?? "",
                        telefono = vacante.Empresa?.Telefono ?? "",
                        direccion = vacante.Empresa?.Direccion ?? "",
                        psServicio = vacante.Empresa?.PSServicio ?? "",
                        puestoPSS = vacante.Empresa?.PuestoPSS ?? "",
                        entrevistador = vacante.Empresa?.Entrevistador ?? "",
                        puestoEntr = vacante.Empresa?.PuestoEntr ?? "",
                        horarioEntr = vacante.Empresa?.HorarioEntr ?? "",
                        diaEntr = vacante.Empresa?.DiaEntr ?? "",
                        email = vacante.Empresa?.Email ?? ""
                    },
                    estatus = vacante.Estatus ?? 1,
                    createdAt = vacante.Fecha_dt ?? vacante.Fecha ?? DateTime.Now,

                    folioSilap = vacante.FolioSIISNE ?? "",
                    tipoVacante = UnmapTipoVacante(vacante.TipoVacante),
                    tipoContrato = "Permanente",
                    turnoLaboral = UnmapTurnoLaboral(vacante.CveTurno),
                    causaOrigen = UnmapCausaOrigen(vacante.CveOrigenVac),
                    experienciaPuesto = UnmapExperienciaPuesto(vacante.CveExperiencia),
                    experienciaAños = UnmapExperienciaPuesto(vacante.CveExperiencia),
                    genero = UnmapGenero(vacante.CveSexo),
                    edoCivil = UnmapEdoCivil(vacante.CveEdoCivil),
                    licenciaManejo = UnmapLicenciaManejo(vacante.CveLicenciaManejo),
                    cartilla = UnmapCartilla(vacante.CveCartilla),
                    edadMin = vacante.Edad1 ?? 18,
                    edadMax = vacante.Edad2 ?? 60,
                    maxPostulaciones = (await GetVacanteMaxPostulacionesMapAsync(vacante.CveVacante)).TryGetValue(vacante.CveVacante, out var mp1) ? mp1 : (int?)null,
                    documentoAcredita = vacante.DocumentoAcredita ?? "No cuenta con constancia",
                    constanciaDocumento = vacante.DocumentoAcredita ?? "No cuenta con constancia",
                    prestacionesLey = vacante.PrestacionesLey == 1,
                    capacitacionEntrenamiento = vacante.Capacitacion == 1,
                    posibilidadesPlanta = vacante.Planta == 1,
                    posibilidadesPromocion = vacante.Promocion == 1,
                    otrasPrestaciones = vacante.OtrasPrest ?? "",
                    describeOferta = vacante.ResumenOferta ?? vacante.Actividades ?? "",
                    resumenOferta = vacante.ResumenOferta ?? vacante.Actividades ?? "",
                    actividadesRealizar = vacante.Actividades ?? "",
                    aclaracionesHorario = vacante.AclaracionesHorario ?? "",
                    observaciones = vacante.Observaciones ?? "",
                    fechaCancelacion = vacante.FechaCancelacion?.ToString("yyyy-MM-dd"),
                    usuarioCancelacion = vacante.UsuarioCancelacion ?? "",
                    motivoCancelacion = vacante.MotivoCancelacion ?? "",
                    solicitaNombre = vacante.PSServicio ?? "",
                    solicitaPuesto = vacante.PuestoPSS ?? "",
                    entrevistaNombre = vacante.Entrevistador ?? "",
                    entrevistaPuesto = vacante.PuestoEntr ?? "",
                    horarioEntrevista = vacante.HorarioEntr ?? "",
                    diasEntrevista = vacante.DiaEntr ?? "",
                    ubicacionCalleNum = vacante.DirUbicacion ?? "",
                    direccion = vacante.DirUbicacion ?? "",
                    ubicacionTelefono = vacante.TelUbicacion ?? "",
                    ubicacionCorreo = vacante.CorreoEUbicacion ?? "",
                    comoEnteroSne = UnmapComoEnteroSne(vacante.CveInfoSEE),
                    vigencia = vacante.Vigencia?.ToString("yyyy-MM-dd") ?? "",
                    modalidades = vacante.VacanteModalidades.Select(vm => vm.Modalidad).ToList(),
                    discapacidades = vacante.Discapacidades.Where(d => d.CveDiscapacidad.HasValue).Select(d => MapDiscapacidadIdToString(d.CveDiscapacidad!.Value)).ToList(),
                    observacionDiscapacidad = vacante.ObservacionDiscapacidad ?? "",
                    cpUbicacion = vacante.CPUbicacion,
                    cveLocalidad = vacante.CveLocalidad,
                    idiomas = vacante.IdiomasVacante?.Select(i => new
                    {
                        idioma = i.Idioma,
                        nivel = i.Nivel,
                        certificacion = i.Certificacion,
                        urlCertificacion = i.UrlCertificacion
                    }).Cast<object>().ToList() ?? new List<object>()
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.ToString() });
            }
        }

        [HttpGet("vacantes")]
        public async Task<IActionResult> GetVacantes([FromQuery] int? empresaId = null)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized();
            }

            int companyId = 0;
            if (userTypeClaim == "EMPRESA")
            {
                int userId = int.Parse(userIdClaim);
                var usuario = await _context.UsuariosActivos
                    .FirstOrDefaultAsync(u => u.Id == userId && u.UserType == "EMPRESA");

                if (usuario == null || !usuario.AsociadoId.HasValue)
                {
                    return NotFound(new { error = "Empresa no asociada o no encontrada." });
                }
                companyId = usuario.AsociadoId.Value;
            }
            else if (empresaId.HasValue && empresaId.Value > 0)
            {
                // Internal roles (CONSEJERO, ADMIN) querying a specific company
                companyId = empresaId.Value;
            }

            // Cargar identificadores de vacantes incorporadas desde BUET
            var buetVacIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var buetVacJsons = new List<string>();
            try
            {
                var ids = await _context.Database
                    .SqlQueryRaw<string>("SELECT DISTINCT CAST(IdBue AS VARCHAR(50)) AS Value FROM Bue_Vacantes_Pendientes WHERE Estatus = 'Incorporado' AND IdBue > 0")
                    .ToListAsync();
                foreach (var bId in ids)
                {
                    if (!string.IsNullOrWhiteSpace(bId)) buetVacIds.Add(bId.Trim());
                }
                var jsons = await _context.Database
                    .SqlQueryRaw<string>("SELECT ISNULL(JsonData, '') AS Value FROM Bue_Vacantes_Pendientes WHERE Estatus = 'Incorporado'")
                    .ToListAsync();
                buetVacJsons.AddRange(jsons.Where(j => !string.IsNullOrWhiteSpace(j)));
            }
            catch { }

            bool EsVacanteOrigenBuet(string? folioSiisne, string? noVacante)
            {
                if (!string.IsNullOrWhiteSpace(folioSiisne) && buetVacIds.Contains(folioSiisne.Trim())) return true;
                if (!string.IsNullOrWhiteSpace(noVacante) && buetVacJsons.Any(j => j.Contains(noVacante.Trim(), StringComparison.OrdinalIgnoreCase))) return true;
                return false;
            }

            if (companyId == 0)
            {
                // For demonstration or internal roles, return all vacancies
                var allVacs = await _context.Vacantes
                    .AsNoTracking()
                    .Include(v => v.Empresa)
                    .Include(v => v.VacanteModalidades)
                    .Include(v => v.Discapacidades)
                    .Include(v => v.IdiomasVacante)
                    .Include(v => v.EnvioSeguimientos)
                    .OrderByDescending(v => v.CveVacante)
                    .Take(500)
                    .ToListAsync();

                var allMunList = await _context.CatMunicipios.AsNoTracking().ToListAsync();
                var munDict = allMunList.GroupBy(m => m.CveMunicipios).ToDictionary(g => g.Key, g => g.First().Nombre ?? "");
                var unOpDictAll = (await _context.CatUnOperativas.AsNoTracking().ToListAsync())
                    .ToDictionary(u => u.CveUnOperativa, u => u.Nombre ?? "");
                var maxPostMapAll = await GetVacanteMaxPostulacionesMapAsync();
                var ocupClasifMapAll = (await _context.DetalleClasificacionOcupacion.AsNoTracking().ToListAsync())
                    .GroupBy(d => d.CveDetalleClasificacion)
                    .ToDictionary(g => g.Key, g => g.First().CveClasificacion);

                var resultAll = new List<object>();
                foreach (var v in allVacs)
                {
                    string munName = "Coatzacoalcos, Ver.";
                    if (v.CveMunicipio.HasValue)
                    {
                        float munKey = (float)v.CveMunicipio.Value;
                        if (munDict.TryGetValue(munKey, out var mName) && !string.IsNullOrEmpty(mName))
                        {
                            munName = mName;
                        }
                    }

                    resultAll.Add(new
                    {
                        id = v.CveVacante,
                        cveVacante = v.CveVacante,
                        noVacante = v.NoVacante ?? $"VAC-{v.CveVacante}",
                        puestoOfrecido = v.PuestoOfrecido,
                        noPlazas = v.NoPlazas ?? 1,
                        salario = v.Salario ?? 0,
                        postuladosCount = v.EnvioSeguimientos.Count(e => e.Status.HasValue && e.Status.Value >= 1 && e.Status.Value <= 4),
                        cveOcupacion = v.CveOcupacion,
                        cveClasificacionOcupacion = v.CveOcupacion.HasValue && ocupClasifMapAll.TryGetValue((int)v.CveOcupacion.Value, out var ocAll) ? ocAll : (int?)null,
                        cveEscolaridadMin = v.CveEscolaridadMin,
                        cveEstado = v.CveEstado,
                        cveMunicipio = v.CveMunicipio,
                        habilidades = v.Habilidades,
                        competencias = v.Competencias,
                        competenciasList = (v.Competencias ?? "").Split(", ").Select(s => s.Trim()).Where(s => !string.IsNullOrEmpty(s)).ToList(),
                        diasLaboralesTipo = v.DiasLaboralesTipo,
                        cveEmpresa = v.CveEmpresa,
                        ocupacion = new { descripcion = v.PuestoOfrecido },
                        municipio = new { nombre = munName },
                        empresa = new
                        {
                            nombre = v.Empresa?.Nombre ?? "",
                            razonSocial = v.Empresa?.Nombre ?? "",
                            telefono = v.Empresa?.Telefono ?? "",
                            direccion = v.Empresa?.Direccion ?? "",
                            psServicio = v.Empresa?.PSServicio ?? "",
                            puestoPSS = v.Empresa?.PuestoPSS ?? "",
                            entrevistador = v.Empresa?.Entrevistador ?? "",
                            puestoEntr = v.Empresa?.PuestoEntr ?? "",
                            horarioEntr = v.Empresa?.HorarioEntr ?? "",
                            diaEntr = v.Empresa?.DiaEntr ?? "",
                            email = v.Empresa?.Email ?? "",
                            publicarBUE = v.Empresa?.PublicarBUE ?? false,
                            certificacionTipo = v.Empresa?.PublicarBUE == true ? "BUET" : v.Empresa?.CertificacionTipo
                        },
                        estatus = v.Estatus ?? 1,
                        createdAt = v.Fecha_dt ?? v.Fecha ?? DateTime.Now,

                        folioSilap = v.FolioSIISNE ?? "",
                        tipoVacante = UnmapTipoVacante(v.TipoVacante),
                        tipoContrato = "Permanente",
                        turnoLaboral = UnmapTurnoLaboral(v.CveTurno),
                        causaOrigen = UnmapCausaOrigen(v.CveOrigenVac),
                        experienciaPuesto = UnmapExperienciaPuesto(v.CveExperiencia),
                        experienciaAños = UnmapExperienciaPuesto(v.CveExperiencia),
                        genero = UnmapGenero(v.CveSexo),
                        edoCivil = UnmapEdoCivil(v.CveEdoCivil),
                        licenciaManejo = UnmapLicenciaManejo(v.CveLicenciaManejo),
                        cartilla = UnmapCartilla(v.CveCartilla),
                        edadMin = v.Edad1 ?? 18,
                        edadMax = v.Edad2 ?? 60,
                        maxPostulaciones = maxPostMapAll.TryGetValue(v.CveVacante, out var mpAll) ? mpAll : (int?)null,
                        documentoAcredita = v.DocumentoAcredita ?? "No cuenta con constancia",
                        constanciaDocumento = v.DocumentoAcredita ?? "No cuenta con constancia",
                        prestacionesLey = v.PrestacionesLey == 1,
                        capacitacionEntrenamiento = v.Capacitacion == 1,
                        posibilidadesPlanta = v.Planta == 1,
                        posibilidadesPromocion = v.Promocion == 1,
                        otrasPrestaciones = v.OtrasPrest ?? "",
                        describeOferta = v.ResumenOferta ?? v.Actividades ?? "",
                        resumenOferta = v.ResumenOferta ?? v.Actividades ?? "",
                        actividadesRealizar = v.Actividades ?? "",
                        aclaracionesHorario = v.AclaracionesHorario ?? "",
                        observaciones = v.Observaciones ?? "",
                        fechaCancelacion = v.FechaCancelacion?.ToString("yyyy-MM-dd"),
                        usuarioCancelacion = v.UsuarioCancelacion ?? "",
                        motivoCancelacion = v.MotivoCancelacion ?? "",
                        solicitaNombre = v.PSServicio ?? "",
                        solicitaPuesto = v.PuestoPSS ?? "",
                        entrevistaNombre = v.Entrevistador ?? "",
                        entrevistaPuesto = v.PuestoEntr ?? "",
                        horarioEntrevista = v.HorarioEntr ?? "",
                        diasEntrevista = v.DiaEntr ?? "",
                        ubicacionCalleNum = v.DirUbicacion ?? "",
                        direccion = v.DirUbicacion ?? "",
                        ubicacionTelefono = v.TelUbicacion ?? "",
                        ubicacionCorreo = v.CorreoEUbicacion ?? "",
                        comoEnteroSne = UnmapComoEnteroSne(v.CveInfoSEE),
                        vigencia = v.Vigencia?.ToString("yyyy-MM-dd") ?? "",
                        modalidades = v.VacanteModalidades.Select(vm => vm.Modalidad).ToList(),
                        discapacidades = v.Discapacidades.Where(d => d.CveDiscapacidad.HasValue).Select(d => MapDiscapacidadIdToString(d.CveDiscapacidad!.Value)).ToList(),
                        observacionDiscapacidad = v.ObservacionDiscapacidad ?? "",
                        idiomas = v.IdiomasVacante?.Select(i => new
                        {
                            idioma = i.Idioma,
                            nivel = i.Nivel,
                            certificacion = i.Certificacion,
                            urlCertificacion = i.UrlCertificacion
                        }).Cast<object>().ToList() ?? new List<object>(),
                        cpUbicacion = v.CPUbicacion,
                        cveLocalidad = v.CveLocalidad,
                        cveUnOperativa = v.CveUnOpertiva ?? 0,
                        oficinaNombre = (v.CveUnOpertiva.HasValue && unOpDictAll.TryGetValue(v.CveUnOpertiva.Value, out var uoNameAll) && !string.IsNullOrWhiteSpace(uoNameAll)) ? uoNameAll : "Sin oficina asignada",
                        publicarBUE = v.PublicarBUE,
                        origenBuet = EsVacanteOrigenBuet(v.FolioSIISNE, v.NoVacante)
                    });
                }
                return Ok(resultAll);
            }

            var vacanciesQuery = await _context.Vacantes
                .Include(v => v.Empresa)
                .Include(v => v.VacanteModalidades)
                .Include(v => v.Discapacidades)
                .Include(v => v.IdiomasVacante)
                .Where(v => v.CveEmpresa == companyId)
                .OrderByDescending(v => v.CveVacante)
                .Select(v => new 
                {
                    Vacante = v,
                    PostuladosCount = v.EnvioSeguimientos.Count(e => e.Status.HasValue && e.Status.Value >= 1 && e.Status.Value <= 4)
                })
                .ToListAsync();

            var allMunListQuery = await _context.CatMunicipios.AsNoTracking().ToListAsync();
            var munDictQuery = allMunListQuery.GroupBy(m => m.CveMunicipios).ToDictionary(g => g.Key, g => g.First().Nombre ?? "");
            var unOpDictQuery = (await _context.CatUnOperativas.AsNoTracking().ToListAsync())
                .ToDictionary(u => u.CveUnOperativa, u => u.Nombre ?? "");
            var maxPostMapQuery = await GetVacanteMaxPostulacionesMapAsync();
            var ocupClasifMapQuery = (await _context.DetalleClasificacionOcupacion.AsNoTracking().ToListAsync())
                .GroupBy(d => d.CveDetalleClasificacion)
                .ToDictionary(g => g.Key, g => g.First().CveClasificacion);

            var result = new List<object>();
            foreach (var item in vacanciesQuery)
            {
                var v = item.Vacante;
                string munName = "Coatzacoalcos, Ver.";
                if (v.CveMunicipio.HasValue)
                {
                    float munKey = (float)v.CveMunicipio.Value;
                    if (munDictQuery.TryGetValue(munKey, out var mName) && !string.IsNullOrEmpty(mName))
                    {
                        munName = mName;
                    }
                }

                result.Add(new
                {
                    id = v.CveVacante,
                    cveVacante = v.CveVacante,
                    noVacante = v.NoVacante ?? $"VAC-{v.CveVacante}",
                    puestoOfrecido = v.PuestoOfrecido,
                    noPlazas = v.NoPlazas ?? 1,
                    salario = v.Salario ?? 0,
                    postuladosCount = item.PostuladosCount,
                    cveOcupacion = v.CveOcupacion,
                    cveClasificacionOcupacion = v.CveOcupacion.HasValue && ocupClasifMapQuery.TryGetValue((int)v.CveOcupacion.Value, out var ocQ) ? ocQ : (int?)null,
                    cveEscolaridadMin = v.CveEscolaridadMin,
                    cveEstado = v.CveEstado,
                    cveMunicipio = v.CveMunicipio,
                    habilidades = v.Habilidades,
                    competencias = v.Competencias,
                    competenciasList = (v.Competencias ?? "").Split(", ").Select(s => s.Trim()).Where(s => !string.IsNullOrEmpty(s)).ToList(),
                    diasLaboralesTipo = v.DiasLaboralesTipo,
                    cveEmpresa = v.CveEmpresa,
                    ocupacion = new { descripcion = v.PuestoOfrecido },
                    municipio = new { nombre = munName },
                    empresa = new
                    {
                        nombre = v.Empresa?.Nombre ?? "",
                        razonSocial = v.Empresa?.Nombre ?? "",
                        telefono = v.Empresa?.Telefono ?? "",
                        direccion = v.Empresa?.Direccion ?? "",
                        psServicio = v.Empresa?.PSServicio ?? "",
                        puestoPSS = v.Empresa?.PuestoPSS ?? "",
                        entrevistador = v.Empresa?.Entrevistador ?? "",
                        puestoEntr = v.Empresa?.PuestoEntr ?? "",
                        horarioEntr = v.Empresa?.HorarioEntr ?? "",
                        diaEntr = v.Empresa?.DiaEntr ?? "",
                        email = v.Empresa?.Email ?? ""
                    },
                    estatus = v.Estatus ?? 1,
                    createdAt = v.Fecha_dt ?? v.Fecha ?? DateTime.Now,

                    folioSilap = v.FolioSIISNE ?? "",
                    tipoVacante = UnmapTipoVacante(v.TipoVacante),
                    tipoContrato = "Permanente",
                    turnoLaboral = UnmapTurnoLaboral(v.CveTurno),
                    causaOrigen = UnmapCausaOrigen(v.CveOrigenVac),
                    experienciaPuesto = UnmapExperienciaPuesto(v.CveExperiencia),
                    experienciaAños = UnmapExperienciaPuesto(v.CveExperiencia),
                    genero = UnmapGenero(v.CveSexo),
                    edoCivil = UnmapEdoCivil(v.CveEdoCivil),
                    licenciaManejo = UnmapLicenciaManejo(v.CveLicenciaManejo),
                    cartilla = UnmapCartilla(v.CveCartilla),
                    edadMin = v.Edad1 ?? 18,
                    edadMax = v.Edad2 ?? 60,
                    maxPostulaciones = maxPostMapQuery.TryGetValue(v.CveVacante, out var mpQ) ? mpQ : (int?)null,
                    documentoAcredita = v.DocumentoAcredita ?? "No cuenta con constancia",
                    constanciaDocumento = v.DocumentoAcredita ?? "No cuenta con constancia",
                    prestacionesLey = v.PrestacionesLey == 1,
                    capacitacionEntrenamiento = v.Capacitacion == 1,
                    posibilidadesPlanta = v.Planta == 1,
                    posibilidadesPromocion = v.Promocion == 1,
                    otrasPrestaciones = v.OtrasPrest ?? "",
                    describeOferta = v.ResumenOferta ?? v.Actividades ?? "",
                    resumenOferta = v.ResumenOferta ?? v.Actividades ?? "",
                    actividadesRealizar = v.Actividades ?? "",
                    aclaracionesHorario = v.AclaracionesHorario ?? "",
                    observaciones = v.Observaciones ?? "",
                    fechaCancelacion = v.FechaCancelacion?.ToString("yyyy-MM-dd"),
                    usuarioCancelacion = v.UsuarioCancelacion ?? "",
                    motivoCancelacion = v.MotivoCancelacion ?? "",
                    solicitaNombre = v.PSServicio ?? "",
                    solicitaPuesto = v.PuestoPSS ?? "",
                    entrevistaNombre = v.Entrevistador ?? "",
                    entrevistaPuesto = v.PuestoEntr ?? "",
                    horarioEntrevista = v.HorarioEntr ?? "",
                    diasEntrevista = v.DiaEntr ?? "",
                    ubicacionCalleNum = v.DirUbicacion ?? "",
                    direccion = v.DirUbicacion ?? "",
                    ubicacionTelefono = v.TelUbicacion ?? "",
                    ubicacionCorreo = v.CorreoEUbicacion ?? "",
                    comoEnteroSne = UnmapComoEnteroSne(v.CveInfoSEE),
                    vigencia = v.Vigencia?.ToString("yyyy-MM-dd") ?? "",
                    modalidades = v.VacanteModalidades.Select(vm => vm.Modalidad).ToList(),
                    discapacidades = v.Discapacidades.Where(d => d.CveDiscapacidad.HasValue).Select(d => MapDiscapacidadIdToString(d.CveDiscapacidad!.Value)).ToList(),
                    observacionDiscapacidad = v.ObservacionDiscapacidad ?? "",
                    idiomas = v.IdiomasVacante?.Select(i => new
                    {
                        idioma = i.Idioma,
                        nivel = i.Nivel,
                        certificacion = i.Certificacion,
                        urlCertificacion = i.UrlCertificacion
                    }).Cast<object>().ToList() ?? new List<object>(),
                    cpUbicacion = v.CPUbicacion,
                    cveLocalidad = v.CveLocalidad,
                    cveUnOperativa = v.CveUnOpertiva ?? 0,
                    oficinaNombre = (v.CveUnOpertiva.HasValue && unOpDictQuery.TryGetValue(v.CveUnOpertiva.Value, out var uoNameQ) && !string.IsNullOrWhiteSpace(uoNameQ)) ? uoNameQ : "Sin oficina asignada",
                    publicarBUE = v.PublicarBUE,
                    origenBuet = EsVacanteOrigenBuet(v.FolioSIISNE, v.NoVacante)
                });
            }

            return Ok(result);
        }

        [HttpPost("vacantes")]
        public async Task<IActionResult> CreateVacante([FromBody] CreateVacanteRequest request)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized();
            }

            int companyId = 0;
            if (userTypeClaim == "EMPRESA")
            {
                int userId = int.Parse(userIdClaim);
                var usuario = await _context.UsuariosActivos
                    .FirstOrDefaultAsync(u => u.Id == userId && u.UserType == "EMPRESA");

                if (usuario == null || !usuario.AsociadoId.HasValue)
                {
                    return NotFound(new { error = "Empresa no asociada." });
                }
                companyId = usuario.AsociadoId.Value;
            }
            else if ((userTypeClaim == "INTERNAL" || userTypeClaim == "ADMIN") && request.CveEmpresa.HasValue)
            {
                companyId = request.CveEmpresa.Value;
            }
            else
            {
                return Unauthorized(new { error = "Solo empresas registradas o consejeros autorizados pueden registrar vacantes." });
            }

            // Identificador GUID único para vinculación oficial con BUET
            string noVacante = Guid.NewGuid().ToString().ToLower();

            DateTime? parsedVigencia = null;
            if (!string.IsNullOrEmpty(request.Vigencia) && DateTime.TryParse(request.Vigencia, out var tempVig))
            {
                parsedVigencia = tempVig;
            }

            var company = (request.CveEstado <= 0 || request.CveMunicipio <= 0)
                ? await _context.Empresas.FindAsync(companyId)
                : null;

            var vacancy = new Vacante
            {
                NoVacante = noVacante,
                PuestoOfrecido = request.PuestoOfrecido,
                CveOcupacion = request.CveOcupacion.HasValue && request.CveOcupacion.Value > 0 ? request.CveOcupacion : null,
                NoPlazas = request.NoPlazas > 0 ? request.NoPlazas : 1,
                Salario = request.Salario,
                CveEscolaridadMin = request.CveEscolaridadMin,
                CveEscolaridadMax = request.CveEscolaridadMax,
                CveEstado = request.CveEstado > 0 ? request.CveEstado : (company?.CveEstados.HasValue == true ? Convert.ToInt32(company.CveEstados.Value) : request.CveEstado),
                CveMunicipio = request.CveMunicipio > 0 ? request.CveMunicipio : (company?.CveMunicipios.HasValue == true ? Convert.ToInt32(company.CveMunicipios.Value) : request.CveMunicipio),
                Habilidades = request.Habilidades,
                Competencias = (request.CompetenciasList != null && request.CompetenciasList.Count > 0) ? string.Join(", ", request.CompetenciasList) : request.Competencias,
                DiasLaboralesTipo = request.DiasLaboralesTipo,
                Estatus = request.Estatus > 0 ? request.Estatus : 1,
                CveEmpresa = companyId,
                PublicarBUE = request.PublicarBUE,
                Fecha = DateTime.Now,

                // New fields mapping
                FolioSIISNE = request.FolioSilap,
                TipoVacante = MapTipoVacante(request.TipoVacante),
                CveTurno = MapTurnoLaboral(request.TurnoLaboral),
                CveOrigenVac = MapCausaOrigen(request.CausaOrigen),
                CveExperiencia = MapExperienciaPuesto(request.ExperienciaPuesto),
                CveSexo = MapGenero(request.Genero),
                CveEdoCivil = MapEdoCivil(request.EdoCivil),
                CveLicenciaManejo = MapLicenciaManejo(request.LicenciaManejo),
                CveCartilla = MapCartilla(request.Cartilla),
                Edad1 = request.EdadMin,
                Edad2 = request.EdadMax,
                DocumentoAcredita = TruncateStr(!string.IsNullOrWhiteSpace(request.DocumentoAcredita) ? request.DocumentoAcredita : request.ConstanciaDocumento, 100),
                PrestacionesLey = (short?)(request.PrestacionesLey ? 1 : 0),
                Capacitacion = (short?)(request.CapacitacionEntrenamiento ? 1 : 0),
                Planta = (short?)(request.PosibilidadesPlanta ? 1 : 0),
                Promocion = (short?)(request.PosibilidadesPromocion ? 1 : 0),
                OtrasPrest = TruncateStr(request.OtrasPrestaciones, 250),
                ResumenOferta = !string.IsNullOrWhiteSpace(request.ResumenOferta) ? request.ResumenOferta : request.DescribeOferta,
                Actividades = !string.IsNullOrWhiteSpace(request.ActividadesRealizar) ? request.ActividadesRealizar : request.DescribeOferta,
                AclaracionesHorario = request.AclaracionesHorario,
                Observaciones = TruncateStr(request.Observaciones, 250),
                PSServicio = request.SolicitaNombre,
                PuestoPSS = request.SolicitaPuesto,
                Entrevistador = request.EntrevistaNombre,
                PuestoEntr = request.EntrevistaPuesto,
                HorarioEntr = request.HorarioEntrevista,
                DiaEntr = request.DiasEntrevista,
                DirUbicacion = request.UbicacionCalleNum,
                TelUbicacion = request.UbicacionTelefono,
                CorreoEUbicacion = request.UbicacionCorreo,
                CveInfoSEE = MapComoEnteroSne(request.ComoEnteroSne),
                Vigencia = parsedVigencia,
                CPUbicacion = request.CPUbicacion,
                CveLocalidad = request.CveLocalidad,
                ObservacionDiscapacidad = request.ObservacionDiscapacidad,
                CapDiferentes = (short?)(request.Discapacidades != null && request.Discapacidades.Count > 0 ? 1 : 0)
            };

            _context.Vacantes.Add(vacancy);
            await _context.SaveChangesAsync();
            await SaveVacanteMaxPostulacionesAsync(vacancy.CveVacante, request.MaxPostulaciones);

            // Push to BUE API if needed
            if (vacancy.PublicarBUE)
            {
                _ = _bueIntegrationService.PublicarVacanteAsync(vacancy);
            }

            // Insert modalities
            var modalidadesList = request.Modalidades ?? new List<string>();
            try
            {
                foreach (var mod in modalidadesList)
                {
                    _context.VacanteModalidades.Add(new VacanteModalidad
                    {
                        IdVacante = vacancy.CveVacante,
                        Modalidad = TruncateStr(mod, 30) ?? mod
                    });
                }
                await _context.SaveChangesAsync();
            }
            catch (Exception exMods)
            {
                Console.WriteLine($"Error al registrar modalidades para la vacante {vacancy.CveVacante}: {exMods.Message}");
            }

            // Insert disabilities
            if (request.Discapacidades != null)
            {
                try
                {
                    foreach (var dis in request.Discapacidades)
                    {
                        _context.DiscapacidadesVacante.Add(new DiscapacidadVac
                        {
                            CveVacante = vacancy.CveVacante,
                            CveDiscapacidad = MapDiscapacidadStringToId(dis)
                        });
                    }
                    await _context.SaveChangesAsync();
                }
                catch (Exception exDis)
                {
                    Console.WriteLine($"Error al registrar discapacidades para la vacante {vacancy.CveVacante}: {exDis.Message}");
                }
            }

            // Insert idiomas
            if (request.Idiomas != null && request.Idiomas.Count > 0)
            {
                try
                {
                    foreach (var item in request.Idiomas)
                    {
                        if (!string.IsNullOrWhiteSpace(item.Idioma))
                        {
                            _context.IdiomaVac.Add(new IdiomaVac
                            {
                                CveVacante = vacancy.CveVacante,
                                Idioma = item.Idioma,
                                Nivel = !string.IsNullOrWhiteSpace(item.Nivel) ? item.Nivel : "Intermedio",
                                Certificacion = item.Certificacion,
                                UrlCertificacion = item.UrlCertificacion
                            });
                        }
                    }
                    await _context.SaveChangesAsync();
                }
                catch (Exception exIdiomas)
                {
                    Console.WriteLine($"Error al registrar idiomas para la vacante {vacancy.CveVacante}: {exIdiomas.Message}");
                }
            }

            // Recalculate Matching Scores for this new vacancy
            try
            {
                await RecalculateScoresForVacancy(vacancy, modalidadesList);
            }
            catch (Exception exRecalc)
            {
                Console.WriteLine($"Error en recalculación de coincidencia: {exRecalc.Message}");
            }

            return Ok(new { message = "Vacante registrada con éxito ante el Servicio Nacional de Empleo.", id = vacancy.CveVacante });
        }

        public class VincularCandidatoRequest
        {
            public int SeekerId { get; set; }
        }

        public class MatchingCandidateRawDto
        {
            public int SeekerId { get; set; }
            public string Nombre { get; set; } = "";
            public string Paterno { get; set; } = "";
            public string Materno { get; set; } = "";
            public string Curp { get; set; } = "";
            public string Telefono { get; set; } = "";
            public string Email { get; set; } = "";
            public string Habilidades { get; set; } = "";
            public decimal? CveEscolaridad { get; set; }
            public string? EscolaridadDesc { get; set; }
            public decimal? CveOcupacion { get; set; }
            public string? OcupacionDesc { get; set; }
            public decimal? CveMunicipio { get; set; }
            public string? MunicipioNombre { get; set; }
            public int CveSolicitud { get; set; }
            public string PuestoSol { get; set; } = "";
            public string ConocimientoyHabilidades { get; set; } = "";
            public decimal? Salario { get; set; }
            public DateTime? FechaSolicitud { get; set; }
            public int? CveExperiencia { get; set; }
        }

        [HttpGet("vacantes/{id}/matching-candidates")]
        public async Task<IActionResult> GetMatchingCandidatesForVacancy(int id)
        {
            var vacancy = await _context.Vacantes
                .Include(v => v.Empresa)
                .FirstOrDefaultAsync(v => v.CveVacante == id);

            if (vacancy == null)
            {
                return NotFound(new { error = "Vacante no encontrada." });
            }

            var diccionario = await _context.DiccionarioOcupacion
                .FirstOrDefaultAsync(d => d.CveOcupacion == vacancy.CveOcupacion);
            
            string? inclusiveTerms = null;
            if (diccionario != null)
            {
                inclusiveTerms = $"{diccionario.PuestosInclusivos} {diccionario.DenominacionesNeutras}".Trim();
            }

            var connection = _context.Database.GetDbConnection();
            if (connection.State != ConnectionState.Open)
            {
                await connection.OpenAsync();
            }

            IEnumerable<MatchingCandidateRawDto> rawCandidates;
            try
            {
                // Invocación a Stored Procedure oficial según las reglas del proyecto
                rawCandidates = await connection.QueryAsync<MatchingCandidateRawDto>(
                    "dbo.sp_Vacantes_ObtenerCandidatosCompatibles",
                    new { CveVacante = id, Top = 100 },
                    commandType: CommandType.StoredProcedure
                );
            }
            catch (Exception)
            {
                // Fallback directo: solo candidatos reales con solicitud activa del año en curso (YEAR(GETDATE()) = 2026) y CURP válida
                string fallbackSql = @"
                    SELECT TOP (80)
                        s.CveSolicitante AS SeekerId,
                        ISNULL(s.Nombre, '') AS Nombre,
                        ISNULL(s.Paterno, '') AS Paterno,
                        ISNULL(s.Materno, '') AS Materno,
                        ISNULL(s.Curp, '') AS Curp,
                        ISNULL(s.Telefono, '') AS Telefono,
                        ISNULL(s.Email, '') AS Email,
                        ISNULL(s.Habilidades, '') AS Habilidades,
                        s.CveEscolaridad,
                        esc.Descripcion AS EscolaridadDesc,
                        ISNULL(sol.CveOcupacion, s.CveOcupacion) AS CveOcupacion,
                        ISNULL(ocup.Descripcion, ISNULL(sol.PuestoSol, 'No especificada')) AS OcupacionDesc,
                        s.CveMunicipio,
                        ISNULL(mun.Nombre, 'Tuxtla Gutiérrez') AS MunicipioNombre,
                        sol.CveSolicitud,
                        ISNULL(sol.PuestoSol, '') AS PuestoSol,
                        ISNULL(sol.ConocimientoyHabilidades, '') AS ConocimientoyHabilidades,
                        sol.Salario,
                        sol.FechaSolicitud,
                        sol.CveExperiencia
                    FROM dbo.Solicitudes sol WITH (NOLOCK)
                    INNER JOIN dbo.Solicitante s WITH (NOLOCK) ON s.CveSolicitante = sol.CveSolicitante
                    LEFT JOIN dbo.CatEscolaridad esc WITH (NOLOCK) ON TRY_CAST(s.CveEscolaridad AS INT) = esc.CveEscolaridad
                    LEFT JOIN dbo.CatOcupacion ocup WITH (NOLOCK) ON TRY_CAST(ISNULL(sol.CveOcupacion, s.CveOcupacion) AS NUMERIC(18,2)) = ocup.CveOcupacion
                    LEFT JOIN dbo.CatMunicipios mun WITH (NOLOCK) ON TRY_CAST(s.CveMunicipio AS INT) = TRY_CAST(mun.CveMunicipios AS INT)
                    WHERE sol.Estatus = 1 
                      AND (sol.FechaSolicitud >= '2026-01-01' OR sol.FechaRegistro >= '2026-01-01')
                      AND s.Curp IS NOT NULL 
                      AND LEN(RTRIM(LTRIM(s.Curp))) >= 10
                      AND NOT EXISTS (
                          SELECT 1 
                          FROM dbo.EnvioSeguimiento es WITH (NOLOCK)
                          WHERE es.CveVacante = @CveVacante 
                            AND es.CveSolicitante = s.CveSolicitante
                      )
                    ORDER BY 
                        CASE 
                            WHEN @PuestoOfrecido <> '' AND sol.PuestoSol LIKE '%' + @PuestoOfrecido + '%' THEN 0
                            ELSE 1
                        END,
                        sol.FechaSolicitud DESC;";

                rawCandidates = await connection.QueryAsync<MatchingCandidateRawDto>(
                    fallbackSql,
                    new { CveVacante = id, PuestoOfrecido = vacancy.PuestoOfrecido ?? "" }
                );
            }

            var rawList = rawCandidates.ToList();
            var seekerIds = rawList.Select(c => c.SeekerId).Distinct().ToList();
            var buetMap = seekerIds.Count > 0
                ? await _context.Solicitantes
                    .Where(s => seekerIds.Contains(s.CveSolicitante))
                    .ToDictionaryAsync(s => s.CveSolicitante, s => s.PublicarBUE)
                : new Dictionary<int, bool>();

            var candidateMatches = new List<object>();

            foreach (var c in rawList)
            {
                var seekerObj = new Solicitante
                {
                    CveSolicitante = c.SeekerId,
                    Nombre = c.Nombre,
                    Paterno = c.Paterno,
                    Materno = c.Materno,
                    Curp = c.Curp,
                    Telefono = c.Telefono,
                    Email = c.Email,
                    Habilidades = c.Habilidades,
                    CveEscolaridad = c.CveEscolaridad,
                    CveOcupacion = c.CveOcupacion?.ToString(),
                    CveMunicipio = c.CveMunicipio
                };

                var activeSolicitudObj = new Solicitud
                {
                    CveSolicitud = c.CveSolicitud,
                    CveSolicitante = c.SeekerId,
                    PuestoSol = c.PuestoSol,
                    ConocimientoyHabilidades = c.ConocimientoyHabilidades,
                    Salario = c.Salario,
                    FechaSolicitud = c.FechaSolicitud,
                    CveOcupacion = c.CveOcupacion,
                    CveExperiencia = c.CveExperiencia
                };

                var matchScore = CalculateMatchScore(vacancy, seekerObj, inclusiveTerms, activeSolicitudObj);

                candidateMatches.Add(new
                {
                    seekerId = c.SeekerId,
                    id = c.SeekerId,
                    cveSolicitante = c.SeekerId,
                    nombre = c.Nombre,
                    paterno = c.Paterno,
                    materno = c.Materno,
                    curp = string.IsNullOrWhiteSpace(c.Curp) ? "NO REGISTRADA" : c.Curp.Trim(),
                    telefono = c.Telefono,
                    email = c.Email,
                    habilidades = c.Habilidades,
                    ocupacion = string.IsNullOrWhiteSpace(c.OcupacionDesc) ? (string.IsNullOrWhiteSpace(c.PuestoSol) ? "No especificada" : c.PuestoSol) : c.OcupacionDesc,
                    escolaridad = string.IsNullOrWhiteSpace(c.EscolaridadDesc) ? "No especificada" : c.EscolaridadDesc,
                    municipio = string.IsNullOrWhiteSpace(c.MunicipioNombre) ? "Tuxtla Gutiérrez" : c.MunicipioNombre,
                    cveEscolaridad = c.CveEscolaridad,
                    cveOcupacion = c.CveOcupacion,
                    cveMunicipio = c.CveMunicipio,
                    publicarBUE = buetMap.TryGetValue(c.SeekerId, out var isBuet) && isBuet,
                    solicitud = new
                    {
                        cveSolicitud = c.CveSolicitud,
                        puestoSol = c.PuestoSol,
                        conocimientos = c.ConocimientoyHabilidades,
                        conocimientoyHabilidades = c.ConocimientoyHabilidades,
                        salario = c.Salario,
                        fechaSolicitud = c.FechaSolicitud?.ToString("yyyy-MM-dd"),
                        cveExperiencia = c.CveExperiencia,
                        experiencia = UnmapExperienciaPuesto(c.CveExperiencia),
                        experienciaAnos = UnmapExperienciaPuesto(c.CveExperiencia)
                    },
                    match = new
                    {
                        scorePuesto = matchScore.ScorePuesto,
                        scoreOcupacion = matchScore.ScoreOcupacion,
                        scoreExperiencia = matchScore.ScoreExperiencia,
                        scoreActividades = matchScore.ScoreActividades,
                        scoreCompetencias = matchScore.ScoreCompetencias,
                        scoreEscolaridad = matchScore.ScoreEscolaridad,
                        scoreTotal = matchScore.ScoreTotal
                    }
                });
            }

            var sortedMatches = candidateMatches
                .OrderByDescending(c => ((dynamic)c).match.scoreTotal)
                .Take(25)
                .ToList();

            return Ok(sortedMatches);
        }

        public class VincularCandidatosBatchRequest
        {
            public List<int> SeekerIds { get; set; } = new();
        }

        [HttpPost("vacantes/{id}/vincular-candidato")]
        public async Task<IActionResult> VincularCandidatoToVacante(int id, [FromBody] VincularCandidatoRequest request)
        {
            var vacancy = await _context.Vacantes.FirstOrDefaultAsync(v => v.CveVacante == id);
            if (vacancy == null) return NotFound(new { error = "Vacante no encontrada." });

            var seeker = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == request.SeekerId);
            if (seeker == null) return NotFound(new { error = "Candidato no encontrado." });

            bool vacanteVerificada = vacancy.PublicarBUE || vacancy.Estatus == 8 || vacancy.Estatus == 7 || vacancy.Estatus == 9;
            bool candidatoVerificado = seeker.PublicarBUE;
            if (!vacanteVerificada && !candidatoVerificado)
                return BadRequest(new { error = "No se puede canalizar o postular: la oferta debe tener certificación (BUET, Solo Colocación o Bolsa Interna) y el candidato debe contar con certificado BUET." });
            if (!vacanteVerificada)
                return BadRequest(new { error = "No se puede canalizar o postular: la oferta debe contar con certificación (BUET, Solo Colocación o Bolsa Interna)." });
            if (!candidatoVerificado)
                return BadRequest(new { error = "No se puede canalizar o postular: el candidato debe contar con el certificado BUET." });

            var alreadyApplied = await _context.EnvioSeguimientos.AnyAsync(e => e.CveVacante == id && e.CveSolicitante == request.SeekerId);
            if (alreadyApplied) return BadRequest(new { error = "El candidato ya está vinculado o postulado a esta vacante." });

            var atencion = new AtencionSolicitante
            {
                CveSolicitante = request.SeekerId,
                CveUser = 1, // System fallback
                Consejera = "Portal Empresa",
                Fecha = DateTime.Today,
                FechaRegistro = DateTime.Now,
                Hora = DateTime.Now.ToString("HH:mm"),
                CveEstatusCita = 2, // Atendido
                CveTipoCita = 1,
                CveExpediente = 1
            };
            _context.AtencionesSolicitante.Add(atencion);
            await _context.SaveChangesAsync();

            var envio = new EnvioSeguimiento
            {
                CveSolicitante = request.SeekerId,
                CveVacante = id,
                NoVacante = vacancy.NoVacante,
                FechaEnvio = DateTime.Today,
                FechaEnvio_dt = DateTime.Today,
                Colocado = "N",
                Status = 1, // Postulado / Canalizado por SNE
                CveAtencion = atencion.CveAtencion
            };

            _context.EnvioSeguimientos.Add(envio);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Candidato vinculado con éxito a la vacante." });
        }

        [HttpPost("vacantes/{id}/vincular-candidatos-batch")]
        public async Task<IActionResult> VincularCandidatosBatch(int id, [FromBody] VincularCandidatosBatchRequest request)
        {
            var vacancy = await _context.Vacantes.FirstOrDefaultAsync(v => v.CveVacante == id);
            if (vacancy == null) return NotFound(new { error = "Vacante no encontrada." });

            if (request.SeekerIds == null || request.SeekerIds.Count == 0)
            {
                return BadRequest(new { error = "No se especificaron candidatos para vincular." });
            }

            int vinculadosCount = 0;
            var today = DateTime.Today;
            var now = DateTime.Now;
            var timeStr = now.ToString("HH:mm");

            int consejeroUserId = 1;
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int uid))
            {
                consejeroUserId = uid;
            }

            foreach (var seekerId in request.SeekerIds.Distinct())
            {
                var alreadyApplied = await _context.EnvioSeguimientos.AnyAsync(e => e.CveVacante == id && e.CveSolicitante == seekerId);
                if (alreadyApplied) continue;

                var atencion = new AtencionSolicitante
                {
                    CveSolicitante = seekerId,
                    CveUser = consejeroUserId,
                    Consejera = "SIVILAB - Cartera Compartida",
                    Fecha = today,
                    FechaRegistro = now,
                    Hora = timeStr,
                    CveEstatusCita = 2,
                    CveTipoCita = 1,
                    CveExpediente = 1
                };
                _context.AtencionesSolicitante.Add(atencion);
                await _context.SaveChangesAsync();

                var envio = new EnvioSeguimiento
                {
                    CveSolicitante = seekerId,
                    CveVacante = id,
                    NoVacante = vacancy.NoVacante,
                    FechaEnvio = today,
                    FechaEnvio_dt = today,
                    Colocado = "N",
                    Status = 1, // Canalizado a la empresa
                    CveAtencion = atencion.CveAtencion
                };
                _context.EnvioSeguimientos.Add(envio);
                vinculadosCount++;
            }

            await _context.SaveChangesAsync();

            return Ok(new { message = $"Se vincularon {vinculadosCount} candidatos exitosamente a la oferta.", vinculadosCount });
        }

        [HttpGet("postulantes")]
        public async Task<IActionResult> GetPostulantes([FromQuery] int? empresaId = null)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized();
            }

            int companyId = 0;
            if (userTypeClaim == "EMPRESA")
            {
                int userId = int.Parse(userIdClaim);
                var usuario = await _context.UsuariosActivos
                    .FirstOrDefaultAsync(u => u.Id == userId && u.UserType == "EMPRESA");

                if (usuario == null || !usuario.AsociadoId.HasValue)
                {
                    return NotFound(new { error = "Empresa no asociada." });
                }
                companyId = usuario.AsociadoId.Value;
            }
            else if (empresaId.HasValue && empresaId.Value > 0)
            {
                // Internal roles (CONSEJERO, ADMIN) querying a specific company
                companyId = empresaId.Value;
            }
            else
            {
                return BadRequest(new { error = "Se requiere empresaId para usuarios internos." });
            }

            var vacanteIds = await _context.Vacantes
                .Where(v => v.CveEmpresa == companyId)
                .Select(v => v.CveVacante)
                .ToListAsync();

            var applications = await _context.EnvioSeguimientos
                .Include(e => e.Solicitante)
                .Include(e => e.Vacante)
                .Where(e => e.CveVacante.HasValue && vacanteIds.Contains(e.CveVacante.Value))
                .Where(e => e.Status.HasValue && e.Status.Value >= 1 && e.Status.Value <= 4)
                .OrderByDescending(e => e.CveEnvio)
                .ToListAsync();

            var enviosIds = applications.Select(a => a.CveEnvio).ToList();
            var observaciones = await _context.SolicitantesObservacion
                .Where(o => enviosIds.Contains(o.CveAtencion))
                .OrderByDescending(o => o.CveObservacion)
                .ToListAsync();

            var causasLegacy = await _context.CausasEnvio
                .Where(c => enviosIds.Contains(c.CveEnvio))
                .ToListAsync();

            var catCausas = await _context.CatCausa.ToListAsync();

            var diccionarioOcupaciones = await _context.DiccionarioOcupacion
                .ToDictionaryAsync(d => d.CveOcupacion, d => $"{d.PuestosInclusivos} {d.DenominacionesNeutras}".Trim());

            var result = new List<object>();
            foreach (var app in applications)
            {
                var appObs = observaciones.Where(o => o.CveAtencion == app.CveEnvio).Select(o => new {
                    id = o.CveObservacion,
                    fecha = o.Fecha?.ToString("yyyy-MM-dd") ?? "",
                    observacion = o.Observacion ?? "",
                    cveUser = o.CveUser
                }).ToList();

                var appCausas = causasLegacy
                    .Where(c => c.CveEnvio == app.CveEnvio)
                    .Select(c => catCausas.FirstOrDefault(cat => cat.CveCausa == c.CveCausa)?.Descripcion)
                    .Where(desc => !string.IsNullOrEmpty(desc))
                    .ToList();

                string? inclusiveTerms = null;
                if (app.Vacante != null && app.Vacante.CveOcupacion.HasValue && diccionarioOcupaciones.TryGetValue(app.Vacante.CveOcupacion.Value, out var terms))
                {
                    inclusiveTerms = terms;
                }

                var matchScoreObj = (app.Solicitante != null && app.Vacante != null) ? CalculateMatchScore(app.Vacante, app.Solicitante, inclusiveTerms) : null;

                result.Add(new
                {
                    id = app.CveEnvio,
                    folio = $"POST-{app.CveSolicitante}-{app.CveVacante}",
                    fechaEnvio = app.FechaEnvio?.ToString("yyyy-MM-dd") ?? app.FechaEnvio_dt?.ToString("yyyy-MM-dd") ?? DateTime.Today.ToString("yyyy-MM-dd"),
                    status = app.Status ?? 1,
                    colocado = app.Colocado ?? "N",
                    FechaCol = app.FechaCol?.ToString("yyyy-MM-dd"),
                    FechaRechazo = app.FechaRechazo?.ToString("yyyy-MM-dd"),
                    buscador = new
                    {
                        id = app.CveSolicitante,
                        nombre = app.Solicitante?.Nombre ?? "Candidato",
                        paterno = app.Solicitante?.Paterno ?? "Desconocido",
                        materno = app.Solicitante?.Materno ?? "",
                        curp = app.Solicitante?.Curp ?? "NO REGISTRADA",
                        email = app.Solicitante?.Email ?? "candidato@sivilab.gob.mx",
                        telefono = app.Solicitante?.Telefono ?? "921-000-0000"
                    },
                    vacante = new
                    {
                        id = app.CveVacante,
                        noVacante = app.Vacante?.NoVacante ?? $"VAC-{app.CveVacante}",
                        puestoOfrecido = app.Vacante?.PuestoOfrecido ?? "Puesto Desconocido"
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
                    seguimientos = appObs,
                    causasLegacy = appCausas
                });
            }

            return Ok(result);
        }

        [HttpPut("postulantes/status")]
        public async Task<IActionResult> UpdatePostulanteStatus([FromBody] UpdatePostulacionEstatusRequest request)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim) || userTypeClaim != "EMPRESA")
            {
                return Unauthorized(new { error = "Solo empresas autorizadas pueden actualizar estatus." });
            }

            var application = await _context.EnvioSeguimientos.FirstOrDefaultAsync(e => e.CveEnvio == request.CanalizacionId);
            if (application == null)
            {
                return NotFound(new { error = "Postulación no encontrada." });
            }

            application.Status = request.Status;
            
            // If status is 4 (Colocado), validate 72h rule and mark as placed
            if (request.Status == 4)
            {
                var minHours = await ConsejerosController.GetHorasMinimasColocacionAsync(_context);
                var error72h = ConsejerosController.ValidateMin72HoursColocacion(application, minHours);
                if (error72h != null)
                {
                    return BadRequest(new { error = error72h });
                }
                application.Colocado = "S";
                application.FechaCol = DateTime.Today;
                application.HoraCol = DateTime.Now.ToString("hh:mm tt");
            }
            else
            {
                application.Colocado = "N";
            }

            _context.Entry(application).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Estatus de postulación actualizado con éxito." });
        }

        // DTOs for Empresa CRUD
        public class CreateEmpresaRequest
        {
            public string Nombre { get; set; } = null!;
            public string RFC { get; set; } = null!;
            public string? Email { get; set; }
            public string? Telefono { get; set; }
            public string? Password { get; set; }
            public decimal? CveEstados { get; set; }
            public decimal? CveMunicipios { get; set; }
            public decimal? CveLocalidad { get; set; }
            public string? Direccion { get; set; }
            public string? NumExterior { get; set; }
            public string? CodigoPostal { get; set; }
            public int? CveActividad { get; set; }
            public short? CveNoTrab { get; set; }
            public string? PSServicio { get; set; }
            public string? PuestoPSS { get; set; }
            public string? Entrevistador { get; set; }
            public string? PuestoEntr { get; set; }
            public string? HorarioEntr { get; set; }
            public string? DiaEntr { get; set; }
            public string? FolioSIISNE { get; set; }
            public bool PublicarBUE { get; set; }
            public string? NoEmpresa { get; set; }
        }

        private object MapEmpresaDto(CatEmpresa e)
        {
            return new
            {
                id = e.CveEmpresa,
                cveEmpresa = e.CveEmpresa,
                nombre = e.Nombre ?? "",
                rfc = e.RFC ?? "",
                email = e.Email ?? "",
                telefono = e.Telefono ?? "",
                cveEstados = e.CveEstados,
                cveMunicipios = e.CveMunicipios,
                cveLocalidad = e.CveLocalidad,
                direccion = e.Direccion ?? "",
                numExterior = e.NumExterior ?? "",
                codigoPostal = e.CodigoPostal ?? "",
                cveActividad = e.CveActividad,
                cveNoTrab = e.CveNoTrab,
                psServicio = e.PSServicio ?? "",
                puestoPSS = e.PuestoPSS ?? "",
                entrevistador = e.Entrevistador ?? "",
                puestoEntr = e.PuestoEntr ?? "",
                horarioEntr = e.HorarioEntr ?? "",
                diaEntr = e.DiaEntr ?? "",
                folioSIISNE = e.FolioSIISNE ?? "",
                password = e.Password ?? "",
                publicarBUE = e.PublicarBUE,
                certificacionTipo = e.PublicarBUE ? "BUET" : e.CertificacionTipo,
                noEmpresa = e.NoEmpresa ?? ""
            };
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetEmpresa(int id)
        {
            var empresa = await _context.Empresas.FirstOrDefaultAsync(e => e.CveEmpresa == id);
            if (empresa == null)
            {
                return NotFound(new { error = "Empresa no encontrada." });
            }
            return Ok(MapEmpresaDto(empresa));
        }

        [HttpGet("profile")]
        public async Task<IActionResult> GetProfile()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim) || userTypeClaim != "EMPRESA")
            {
                return Unauthorized();
            }

            int userId = int.Parse(userIdClaim);
            var usuario = await _context.UsuariosActivos
                .FirstOrDefaultAsync(u => u.Id == userId && u.UserType == "EMPRESA");

            if (usuario == null || !usuario.AsociadoId.HasValue)
            {
                return NotFound(new { error = "Empresa no asociada o no encontrada." });
            }

            var empresa = await _context.Empresas.FirstOrDefaultAsync(e => e.CveEmpresa == usuario.AsociadoId.Value);
            if (empresa == null)
            {
                return NotFound(new { error = "Empresa no encontrada en catálogo." });
            }

            return Ok(MapEmpresaDto(empresa));
        }

        [HttpPost]
        public async Task<IActionResult> CreateEmpresa([FromBody] CreateEmpresaRequest request)
        {
            var existing = await _context.Empresas.FirstOrDefaultAsync(e => e.RFC == request.RFC);
            if (existing != null)
            {
                return BadRequest(new { error = "Ya existe una empresa registrada con ese RFC." });
            }

            var empresa = new CatEmpresa
            {
                Nombre = request.Nombre,
                RFC = request.RFC,
                Email = request.Email,
                Telefono = request.Telefono,
                Password = request.Password ?? "123456",
                CveEstados = request.CveEstados,
                CveMunicipios = request.CveMunicipios,
                CveLocalidad = request.CveLocalidad,
                Direccion = request.Direccion,
                NumExterior = request.NumExterior,
                CodigoPostal = request.CodigoPostal,
                CveActividad = request.CveActividad,
                CveNoTrab = request.CveNoTrab,
                PSServicio = request.PSServicio,
                PuestoPSS = request.PuestoPSS,
                Entrevistador = request.Entrevistador,
                PuestoEntr = request.PuestoEntr,
                HorarioEntr = request.HorarioEntr,
                DiaEntr = request.DiaEntr,
                FolioSIISNE = request.FolioSIISNE,
                PublicarBUE = request.PublicarBUE,
                NoEmpresa = !string.IsNullOrWhiteSpace(request.NoEmpresa)
                    ? request.NoEmpresa.Trim().ToLower()
                    : Guid.NewGuid().ToString().ToLower()
            };

            _context.Empresas.Add(empresa);
            await _context.SaveChangesAsync();

            // Push to BUE API if needed
            if (empresa.PublicarBUE)
            {
                _ = _bueIntegrationService.PublicarEmpresaAsync(empresa);
            }

            return Ok(new { message = "Empresa registrada con éxito en el sistema.", id = empresa.CveEmpresa });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateEmpresa(int id, [FromBody] CreateEmpresaRequest request)
        {
            var empresa = await _context.Empresas.FirstOrDefaultAsync(e => e.CveEmpresa == id);
            if (empresa == null)
            {
                return NotFound(new { error = "Empresa no encontrada." });
            }

            empresa.Nombre = request.Nombre;
            empresa.RFC = request.RFC;
            empresa.Email = request.Email;
            empresa.Telefono = request.Telefono;
            if (!string.IsNullOrEmpty(request.Password))
            {
                empresa.Password = request.Password;
            }
            empresa.CveEstados = request.CveEstados;
            empresa.CveMunicipios = request.CveMunicipios;
            empresa.CveLocalidad = request.CveLocalidad;
            empresa.Direccion = request.Direccion;
            empresa.NumExterior = request.NumExterior;
            empresa.CodigoPostal = request.CodigoPostal;
            empresa.CveActividad = request.CveActividad;
            empresa.CveNoTrab = request.CveNoTrab;
            empresa.PSServicio = request.PSServicio;
            empresa.PuestoPSS = request.PuestoPSS;
            empresa.Entrevistador = request.Entrevistador;
            empresa.PuestoEntr = request.PuestoEntr;
            empresa.HorarioEntr = request.HorarioEntr;
            empresa.DiaEntr = request.DiaEntr;
            empresa.FolioSIISNE = request.FolioSIISNE;
            empresa.PublicarBUE = request.PublicarBUE;

            _context.Entry(empresa).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            // Push to BUE API if needed
            if (empresa.PublicarBUE)
            {
                _ = _bueIntegrationService.PublicarEmpresaAsync(empresa);
            }

            return Ok(new { message = "Empresa actualizada con éxito." });
        }

        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile([FromBody] CreateEmpresaRequest request)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userTypeClaim = User.FindFirst("UserType")?.Value;

            if (string.IsNullOrEmpty(userIdClaim) || userTypeClaim != "EMPRESA")
            {
                return Unauthorized();
            }

            int userId = int.Parse(userIdClaim);
            var usuario = await _context.UsuariosActivos
                .FirstOrDefaultAsync(u => u.Id == userId && u.UserType == "EMPRESA");

            if (usuario == null || !usuario.AsociadoId.HasValue)
            {
                return NotFound(new { error = "Empresa no asociada." });
            }

            return await UpdateEmpresa(usuario.AsociadoId.Value, request);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteEmpresa(int id)
        {
            var empresa = await _context.Empresas.FirstOrDefaultAsync(e => e.CveEmpresa == id);
            if (empresa == null)
            {
                return NotFound(new { error = "Empresa no encontrada." });
            }

            var vacs = await _context.Vacantes.Where(v => v.CveEmpresa == id).ToListAsync();
            _context.Empresas.Remove(empresa);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Empresa eliminada con éxito." });
        }

        [HttpPut("vacantes/{id}")]
        public async Task<IActionResult> UpdateVacante(int id, [FromBody] CreateVacanteRequest request)
        {
            try
            {
                var vacancy = await _context.Vacantes.Include(v => v.Empresa).FirstOrDefaultAsync(v => v.CveVacante == id);
                if (vacancy == null)
                {
                    return NotFound(new { error = "Vacante no encontrada." });
                }

                vacancy.PuestoOfrecido = TruncateStr(request.PuestoOfrecido, 100) ?? vacancy.PuestoOfrecido;
                vacancy.CveOcupacion = request.CveOcupacion.HasValue && request.CveOcupacion.Value > 0 ? request.CveOcupacion : null;
                vacancy.NoPlazas = request.NoPlazas > 0 ? request.NoPlazas : 1;
                vacancy.Salario = request.Salario;
                vacancy.CveEscolaridadMin = request.CveEscolaridadMin;
                vacancy.CveEscolaridadMax = request.CveEscolaridadMax;
                vacancy.CveEstado = request.CveEstado > 0
                    ? request.CveEstado
                    : (vacancy.Empresa?.CveEstados.HasValue == true ? Convert.ToInt32(vacancy.Empresa.CveEstados.Value) : vacancy.CveEstado);
                vacancy.CveMunicipio = request.CveMunicipio > 0
                    ? request.CveMunicipio
                    : (vacancy.Empresa?.CveMunicipios.HasValue == true ? Convert.ToInt32(vacancy.Empresa.CveMunicipios.Value) : vacancy.CveMunicipio);
                vacancy.Habilidades = request.Habilidades;
                vacancy.Competencias = (request.CompetenciasList != null && request.CompetenciasList.Count > 0) ? string.Join(", ", request.CompetenciasList) : request.Competencias;
                vacancy.DiasLaboralesTipo = TruncateStr(request.DiasLaboralesTipo, 50);
                vacancy.Estatus = request.Estatus > 0 ? request.Estatus : vacancy.Estatus;
                vacancy.PublicarBUE = request.PublicarBUE;

                // New fields mapping
                vacancy.FolioSIISNE = TruncateStr(request.FolioSilap, 20);
                vacancy.TipoVacante = MapTipoVacante(request.TipoVacante);
                vacancy.CveTurno = MapTurnoLaboral(request.TurnoLaboral);
                vacancy.CveOrigenVac = MapCausaOrigen(request.CausaOrigen);
                vacancy.CveExperiencia = MapExperienciaPuesto(request.ExperienciaPuesto);
                vacancy.CveSexo = MapGenero(request.Genero);
                vacancy.CveEdoCivil = MapEdoCivil(request.EdoCivil);
                vacancy.CveLicenciaManejo = MapLicenciaManejo(request.LicenciaManejo);
                vacancy.CveCartilla = MapCartilla(request.Cartilla);
                vacancy.Edad1 = request.EdadMin;
                vacancy.Edad2 = request.EdadMax;
                vacancy.DocumentoAcredita = TruncateStr(!string.IsNullOrWhiteSpace(request.DocumentoAcredita) ? request.DocumentoAcredita : request.ConstanciaDocumento, 100);
                vacancy.PrestacionesLey = (short?)(request.PrestacionesLey ? 1 : 0);
                vacancy.Capacitacion = (short?)(request.CapacitacionEntrenamiento ? 1 : 0);
                vacancy.Planta = (short?)(request.PosibilidadesPlanta ? 1 : 0);
                vacancy.Promocion = (short?)(request.PosibilidadesPromocion ? 1 : 0);
                vacancy.OtrasPrest = TruncateStr(request.OtrasPrestaciones, 250);
                vacancy.ResumenOferta = !string.IsNullOrWhiteSpace(request.ResumenOferta) ? request.ResumenOferta : request.DescribeOferta;
                vacancy.Actividades = !string.IsNullOrWhiteSpace(request.ActividadesRealizar) ? request.ActividadesRealizar : request.DescribeOferta;
                vacancy.AclaracionesHorario = request.AclaracionesHorario;
                vacancy.Observaciones = TruncateStr(request.Observaciones, 250);
                vacancy.PSServicio = TruncateStr(request.SolicitaNombre, 60);
                vacancy.PuestoPSS = TruncateStr(request.SolicitaPuesto, 60);
                vacancy.Entrevistador = TruncateStr(request.EntrevistaNombre, 60);
                vacancy.PuestoEntr = TruncateStr(request.EntrevistaPuesto, 60);
                vacancy.HorarioEntr = TruncateStr(request.HorarioEntrevista, 40);
                vacancy.DiaEntr = TruncateStr(request.DiasEntrevista, 150);
                vacancy.DirUbicacion = TruncateStr(request.UbicacionCalleNum, 100);
                vacancy.TelUbicacion = TruncateStr(request.UbicacionTelefono, 20);
                vacancy.CorreoEUbicacion = TruncateStr(request.UbicacionCorreo, 50);
                vacancy.CveInfoSEE = MapComoEnteroSne(request.ComoEnteroSne);

                if (!string.IsNullOrEmpty(request.Vigencia) && DateTime.TryParse(request.Vigencia, out var parsedVig))
                {
                    vacancy.Vigencia = parsedVig;
                }

                vacancy.CPUbicacion = request.CPUbicacion;
                vacancy.CveLocalidad = request.CveLocalidad;
                vacancy.ObservacionDiscapacidad = request.ObservacionDiscapacidad;
                vacancy.CapDiferentes = (short?)(request.Discapacidades != null && request.Discapacidades.Count > 0 ? 1 : 0);

                _context.Entry(vacancy).Property(v => v.Fecha_dt).IsModified = false;
                await _context.SaveChangesAsync();
                await SaveVacanteMaxPostulacionesAsync(vacancy.CveVacante, request.MaxPostulaciones);

                var modalidadesList = request.Modalidades ?? new List<string>();
                try
                {
                    var existingMods = await _context.VacanteModalidades.Where(vm => vm.IdVacante == id).ToListAsync();
                    _context.VacanteModalidades.RemoveRange(existingMods);
                    
                    foreach (var mod in modalidadesList)
                    {
                        _context.VacanteModalidades.Add(new VacanteModalidad
                        {
                            IdVacante = id,
                            Modalidad = TruncateStr(mod, 30) ?? mod
                        });
                    }
                    await _context.SaveChangesAsync();
                }
                catch (Exception exMods)
                {
                    Console.WriteLine($"Error al actualizar modalidades para la vacante {id}: {exMods.Message}");
                }

                try
                {
                    var existingDisabilities = await _context.DiscapacidadesVacante.Where(d => d.CveVacante == id).ToListAsync();
                    _context.DiscapacidadesVacante.RemoveRange(existingDisabilities);

                    if (request.Discapacidades != null)
                    {
                        foreach (var dis in request.Discapacidades)
                        {
                            _context.DiscapacidadesVacante.Add(new DiscapacidadVac
                            {
                                CveVacante = id,
                                CveDiscapacidad = MapDiscapacidadStringToId(dis)
                            });
                        }
                        await _context.SaveChangesAsync();
                    }
                }
                catch (Exception exDis)
                {
                    Console.WriteLine($"Error al actualizar discapacidades para la vacante {id}: {exDis.Message}");
                }

                if (request.Idiomas != null)
                {
                    try
                    {
                        var existingIdiomas = await _context.IdiomaVac.Where(i => i.CveVacante == id).ToListAsync();
                        _context.IdiomaVac.RemoveRange(existingIdiomas);
                        await _context.SaveChangesAsync();

                        foreach (var item in request.Idiomas)
                        {
                            if (!string.IsNullOrWhiteSpace(item.Idioma))
                            {
                                _context.IdiomaVac.Add(new IdiomaVac
                                {
                                    CveVacante = id,
                                    Idioma = item.Idioma,
                                    Nivel = !string.IsNullOrWhiteSpace(item.Nivel) ? item.Nivel : "Intermedio",
                                    Certificacion = item.Certificacion,
                                    UrlCertificacion = item.UrlCertificacion
                                });
                            }
                        }
                        await _context.SaveChangesAsync();
                    }
                    catch (Exception exIdiomas)
                    {
                        Console.WriteLine($"Error al actualizar idiomas para la vacante {id}: {exIdiomas.Message}");
                    }
                }

                try
                {
                    await RecalculateScoresForVacancy(vacancy, modalidadesList);
                }
                catch (Exception exRecalc)
                {
                    Console.WriteLine($"Error al recalculación de coincidencia para la vacante {id}: {exRecalc.Message}");
                }

                return Ok(new { message = "Vacante actualizada con éxito." });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error en UpdateVacante para id {id}: {ex.Message}");
                return StatusCode(500, new { error = "Error al actualizar vacante: " + ex.Message });
            }
        }

        [HttpPut("vacantes/{id}/cancelar")]
        public async Task<IActionResult> CancelVacante(int id, [FromBody] CancelVacanteRequest request)
        {
            try
            {
                var vacancy = await _context.Vacantes.Include(v => v.Empresa).FirstOrDefaultAsync(v => v.CveVacante == id);
                if (vacancy == null)
                {
                    return NotFound(new { error = "Vacante no encontrada." });
                }

                vacancy.Estatus = 3; // 3 = Cancelada
                vacancy.FechaCancelacion = request.FechaCancelacion ?? DateTime.Now;
                vacancy.UsuarioCancelacion = TruncateStr(request.UsuarioCancelacion, 150) ?? "Usuario SIVILAB";
                vacancy.MotivoCancelacion = request.MotivoCancelacion;

                await _context.SaveChangesAsync();

                return Ok(new
                {
                    message = "Vacante cancelada exitosamente.",
                    id = vacancy.CveVacante,
                    estatus = vacancy.Estatus,
                    fechaCancelacion = vacancy.FechaCancelacion?.ToString("yyyy-MM-dd"),
                    usuarioCancelacion = vacancy.UsuarioCancelacion,
                    motivoCancelacion = vacancy.MotivoCancelacion
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error al cancelar vacante {id}: {ex.Message}");
                return StatusCode(500, new { error = "Error al cancelar la vacante: " + ex.Message });
            }
        }

        [HttpPut("vacantes/{id}/reactivar")]
        public async Task<IActionResult> ReactivarVacante(int id, [FromBody] ReactivarVacanteRequest request)
        {
            try
            {
                var vacancy = await _context.Vacantes.Include(v => v.Empresa).FirstOrDefaultAsync(v => v.CveVacante == id);
                if (vacancy == null)
                {
                    return NotFound(new { error = "Vacante no encontrada." });
                }

                if (vacancy.Estatus != 3)
                {
                    return BadRequest(new { error = "La vacante no está cancelada." });
                }

                vacancy.Estatus = 1; // 1 = Vigente / Activa
                
                string reactivador = TruncateStr(request.Usuario, 150) ?? "Usuario SIVILAB";
                string previo = string.IsNullOrEmpty(vacancy.MotivoCancelacion) ? "" : $"\n---\nHistorial previo:\n{vacancy.MotivoCancelacion}";
                vacancy.MotivoCancelacion = $"[Reactivada el {DateTime.Now:dd/MM/yyyy HH:mm} por {reactivador}]{previo}";
                
                vacancy.FechaCancelacion = null;
                vacancy.UsuarioCancelacion = null;

                await _context.SaveChangesAsync();

                return Ok(new
                {
                    message = "Vacante reactivada exitosamente.",
                    id = vacancy.CveVacante,
                    estatus = vacancy.Estatus,
                    motivoCancelacion = vacancy.MotivoCancelacion
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error al reactivar vacante {id}: {ex.Message}");
                return StatusCode(500, new { error = "Error al reactivar la vacante: " + ex.Message });
            }
        }

        [HttpDelete("vacantes/{id}")]
        public async Task<IActionResult> DeleteVacante(int id)
        {
            var vacancy = await _context.Vacantes.FirstOrDefaultAsync(v => v.CveVacante == id);
            if (vacancy == null)
            {
                return NotFound(new { error = "Vacante no encontrada." });
            }

            var mods = await _context.VacanteModalidades.Where(vm => vm.IdVacante == id).ToListAsync();
            _context.VacanteModalidades.RemoveRange(mods);

            var scores = await _context.MatchingScores.Where(ms => ms.IdVacante == id).ToListAsync();
            _context.MatchingScores.RemoveRange(scores);

            _context.Vacantes.Remove(vacancy);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Vacante eliminada con éxito." });
        }

        [HttpPut("vacantes/{id}/status")]
        public async Task<IActionResult> UpdateVacanteStatus(int id, [FromBody] UpdateVacanteEstatusRequest request)
        {
            var vacancy = await _context.Vacantes.FirstOrDefaultAsync(v => v.CveVacante == id);
            if (vacancy == null)
            {
                return NotFound(new { error = "Vacante no encontrada." });
            }

            vacancy.Estatus = request.Estatus;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Estatus de vacante actualizado con éxito." });
        }

        private async Task RecalculateScoresForVacancy(Vacante vacancy, List<string> vacancyModalities)
        {
            // Remove existing scores for this vacancy
            var existingScores = await _context.MatchingScores
                .Where(m => m.IdVacante == vacancy.CveVacante)
                .ToListAsync();
            _context.MatchingScores.RemoveRange(existingScores);
            await _context.SaveChangesAsync();

            // Fetch active seekers
            var seekers = await _context.Solicitantes
                .Include(s => s.SolicitudHabilidades)
                .Include(s => s.SolicitudModalidades)
                .Where(s => s.Estatus == "1" || s.Estatus == "A")
                .ToListAsync();

            foreach (var seeker in seekers)
            {
                var matchScore = CalculateMatchScore(vacancy, seeker);
                _context.MatchingScores.Add(matchScore);
            }

            await _context.SaveChangesAsync();
        }

        public static MatchingScore CalculateMatchScore(Vacante vacancy, Solicitante seeker, string? inclusiveTerms = null, Solicitud? activeSolicitud = null)
        {
            static string CleanText(string? text)
            {
                if (string.IsNullOrWhiteSpace(text)) return string.Empty;
                var normalized = text.Normalize(System.Text.NormalizationForm.FormD);
                var sb = new System.Text.StringBuilder();
                foreach (var c in normalized)
                {
                    if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark)
                    {
                        if (char.IsLetterOrDigit(c) || char.IsWhiteSpace(c))
                            sb.Append(c);
                        else
                            sb.Append(' ');
                    }
                }
                return sb.ToString().Normalize(System.Text.NormalizationForm.FormC).ToLowerInvariant();
            }

            static HashSet<string> GetKeywords(string text)
            {
                var stopWords = new HashSet<string> { "de", "la", "el", "los", "las", "en", "y", "del", "un", "una", "unos", "unas", "para", "por", "con", "sin", "sobre", "a", "al", "o", "e", "u" };
                return CleanText(text)
                    .Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries)
                    .Select(w => w.Trim())
                    .Where(w => w.Length > 2 && !stopWords.Contains(w))
                    .ToHashSet();
            }

            // 1. Puesto Ofrecido vs Puesto Solicitado (25%)
            double scorePuesto = 0.0;
            string vacPuestoClean = CleanText(vacancy.PuestoOfrecido);
            if (!string.IsNullOrWhiteSpace(inclusiveTerms))
            {
                vacPuestoClean += " " + CleanText(inclusiveTerms);
            }

            string seekerPuestoClean = CleanText(activeSolicitud?.PuestoSol);
            if (string.IsNullOrEmpty(seekerPuestoClean))
            {
                seekerPuestoClean = CleanText(seeker.Habilidades ?? seeker.Otrosestudios);
            }

            if (!string.IsNullOrEmpty(vacPuestoClean) && !string.IsNullOrEmpty(seekerPuestoClean))
            {
                if (vacPuestoClean == seekerPuestoClean || vacPuestoClean.Contains(seekerPuestoClean) || seekerPuestoClean.Contains(vacPuestoClean))
                {
                    scorePuesto = 25.0;
                }
                else
                {
                    var vacWords = GetKeywords(vacPuestoClean);
                    var seekerWords = GetKeywords(seekerPuestoClean);
                    if (vacWords.Count > 0 && seekerWords.Count > 0)
                    {
                        int matches = vacWords.Intersect(seekerWords).Count();
                        if (matches > 0)
                        {
                            double ratio = (double)matches / Math.Min(vacWords.Count, seekerWords.Count);
                            scorePuesto = Math.Round(Math.Min(25.0, ratio * 20.0 + 5.0), 1);
                        }
                        else
                        {
                            scorePuesto = 0.0;
                        }
                    }
                }
            }
            else if (string.IsNullOrEmpty(seekerPuestoClean) && !string.IsNullOrEmpty(vacPuestoClean))
            {
                scorePuesto = 5.0;
            }

            // 2. Ocupación (25%)
            double scoreOcupacion = 0.0;
            string? seekerOcupStr = activeSolicitud?.CveOcupacion?.ToString() ?? seeker.CveOcupacion;
            if (vacancy.CveOcupacion.HasValue && !string.IsNullOrEmpty(seekerOcupStr) && decimal.TryParse(seekerOcupStr, out decimal seekerOcupDec))
            {
                int vacCode = (int)vacancy.CveOcupacion.Value;
                int seekCode = (int)seekerOcupDec;
                if (vacCode == seekCode)
                {
                    scoreOcupacion = 25.0; // Ocupación exacta (4 dígitos)
                }
                else if (vacCode / 10 == seekCode / 10)
                {
                    scoreOcupacion = 18.0; // Mismo grupo unitario (3 dígitos)
                }
                else if (vacCode / 100 == seekCode / 100)
                {
                    scoreOcupacion = 10.0; // Mismo subgrupo (2 dígitos)
                }
                else if (vacCode / 1000 == seekCode / 1000)
                {
                    scoreOcupacion = 4.0;  // Mismo gran grupo (1 dígito)
                }
                else
                {
                    scoreOcupacion = 0.0;
                }
            }

            // 3. Experiencia y Conocimientos Técnicos (15%)
            double scoreExperiencia = 0.0;
            string vacHabs = vacancy.Habilidades ?? "";
            string seekerConoc = activeSolicitud?.ConocimientoyHabilidades ?? seeker.Habilidades ?? seeker.Otrosestudios ?? "";
            var vacExpWords = GetKeywords(vacHabs);
            var seekerExpWords = GetKeywords(seekerConoc);
            if (vacExpWords.Count > 0 && seekerExpWords.Count > 0)
            {
                int matches = vacExpWords.Intersect(seekerExpWords).Count();
                if (matches > 0)
                {
                    scoreExperiencia = Math.Min(15.0, matches * 3.5);
                }
                else
                {
                    scoreExperiencia = 0.0;
                }
            }
            else if (vacExpWords.Count == 0)
            {
                scoreExperiencia = 5.0; // Vacante no requiere habilidades técnicas específicas
            }

            // 4. Actividades o Funciones (10%)
            double scoreActividades = 0.0;
            string vacAct = vacancy.Actividades ?? "";
            string seekerBackground = $"{activeSolicitud?.PuestoSol} {activeSolicitud?.ConocimientoyHabilidades} {seeker.Habilidades}";
            var vacActWords = GetKeywords(vacAct);
            var seekerBgWords = GetKeywords(seekerBackground);
            if (vacActWords.Count > 0 && seekerBgWords.Count > 0)
            {
                int matches = vacActWords.Intersect(seekerBgWords).Count();
                if (matches > 0)
                {
                    scoreActividades = Math.Min(10.0, matches * 2.5);
                }
                else
                {
                    scoreActividades = 0.0;
                }
            }
            else if (vacActWords.Count == 0)
            {
                scoreActividades = 3.0; // Vacante sin actividades redactadas
            }

            // 5. Competencias (15%)
            double scoreCompetencias = 0.0;
            string vacComp = vacancy.Competencias ?? "";
            string seekerComp = seeker.Habilidades ?? "";
            if (!string.IsNullOrWhiteSpace(vacComp))
            {
                var vacCompList = vacComp.Split(new[] { ',', ';', '/' }, StringSplitOptions.RemoveEmptyEntries)
                                         .Select(c => CleanText(c))
                                         .Where(c => c.Length > 2)
                                         .ToList();
                if (vacCompList.Count > 0)
                {
                    var seekerCompList = seekerComp.Split(new[] { ',', ';', '/' }, StringSplitOptions.RemoveEmptyEntries)
                                                   .Select(c => CleanText(c))
                                                   .Where(c => c.Length > 2)
                                                   .ToList();
                    int matches = vacCompList.Count(vc => seekerCompList.Any(sc => sc.Contains(vc) || vc.Contains(sc)));
                    if (matches > 0)
                    {
                        scoreCompetencias = Math.Min(15.0, ((double)matches / vacCompList.Count) * 15.0);
                    }
                    else
                    {
                        scoreCompetencias = 2.0;
                    }
                }
                else
                {
                    scoreCompetencias = 8.0;
                }
            }
            else
            {
                scoreCompetencias = 8.0; // Vacante sin competencias específicas
            }

            // 6. Escolaridad (10%)
            double scoreEscolaridad = 10.0;
            if (vacancy.CveEscolaridadMin.HasValue && vacancy.CveEscolaridadMin.Value > 0)
            {
                decimal seekEsc = seeker.CveEscolaridad ?? 0;
                decimal vacEsc = vacancy.CveEscolaridadMin.Value;
                if (seekEsc >= vacEsc)
                {
                    scoreEscolaridad = 10.0;
                }
                else if (seekEsc == vacEsc - 1)
                {
                    scoreEscolaridad = 5.0;
                }
                else
                {
                    scoreEscolaridad = 0.0;
                }
            }

            double scoreTotal = Math.Min(100.0, scorePuesto + scoreOcupacion + scoreExperiencia + scoreActividades + scoreCompetencias + scoreEscolaridad);

            return new MatchingScore
            {
                IdSolicitud = seeker.CveSolicitante,
                IdVacante = vacancy.CveVacante,
                ScorePuesto = (decimal)Math.Round(scorePuesto, 1),
                ScoreOcupacion = (decimal)Math.Round(scoreOcupacion, 1),
                ScoreExperiencia = (decimal)Math.Round(scoreExperiencia, 1),
                ScoreActividades = (decimal)Math.Round(scoreActividades, 1),
                ScoreCompetencias = (decimal)Math.Round(scoreCompetencias, 1),
                ScoreEscolaridad = (decimal)Math.Round(scoreEscolaridad, 1),
                ScoreTotal = (decimal)Math.Round(scoreTotal, 1),
                FechaCalculo = DateTime.Now
            };
        }

        private static int? MapTipoVacante(string? value)
        {
            if (string.IsNullOrEmpty(value)) return 1;
            return value.ToLower() switch
            {
                "normal" => 1,
                "temporal" => 12,
                string s when s.Contains("capacitaci") => 13,
                string s when s.Contains("practic") => 1,
                _ => 1
            };
        }

        private static string UnmapTipoVacante(int? value)
        {
            return value switch
            {
                1 => "Normal",
                12 => "Temporal",
                13 => "Capacitaci\u00f3n",
                _ => "Normal"
            };
        }

        private async Task<Dictionary<int, int?>> GetVacanteMaxPostulacionesMapAsync(int? singleVacId = null)
        {
            var map = new Dictionary<int, int?>();
            try
            {
                if (singleVacId.HasValue)
                {
                    var pId = new Microsoft.Data.SqlClient.SqlParameter("@Id", singleVacId.Value);
                    var rows = await _context.Database
                        .SqlQueryRaw<string>(@"
                            IF COL_LENGTH('dbo.Vacantes', 'MaxPostulaciones') IS NOT NULL
                                SELECT CAST(CveVacante AS VARCHAR(20)) + '|' + ISNULL(CAST(MaxPostulaciones AS VARCHAR(20)), '') AS Value
                                FROM dbo.Vacantes WHERE CveVacante = @Id
                            ELSE
                                SELECT CAST(NULL AS VARCHAR(50)) AS Value WHERE 1 = 0", pId)
                        .ToListAsync();
                    foreach (var r in rows)
                    {
                        var parts = (r ?? "").Split('|', 2);
                        if (parts.Length == 2 && int.TryParse(parts[0], out var vid))
                            map[vid] = int.TryParse(parts[1], out var mp) && mp > 0 ? mp : null;
                    }
                }
                else
                {
                    var rows = await _context.Database
                        .SqlQueryRaw<string>(@"
                            IF COL_LENGTH('dbo.Vacantes', 'MaxPostulaciones') IS NOT NULL
                                SELECT CAST(CveVacante AS VARCHAR(20)) + '|' + CAST(MaxPostulaciones AS VARCHAR(20)) AS Value
                                FROM dbo.Vacantes WHERE MaxPostulaciones IS NOT NULL AND MaxPostulaciones > 0
                            ELSE
                                SELECT CAST(NULL AS VARCHAR(50)) AS Value WHERE 1 = 0")
                        .ToListAsync();
                    foreach (var r in rows)
                    {
                        var parts = (r ?? "").Split('|', 2);
                        if (parts.Length == 2 && int.TryParse(parts[0], out var vid) && int.TryParse(parts[1], out var mp))
                            map[vid] = mp > 0 ? mp : null;
                    }
                }
            }
            catch { }
            return map;
        }

        private async Task SaveVacanteMaxPostulacionesAsync(int cveVacante, int? maxPostulaciones)
        {
            try
            {
                var pId = new Microsoft.Data.SqlClient.SqlParameter("@Id", cveVacante);
                var pMax = new Microsoft.Data.SqlClient.SqlParameter(
                    "@MaxP",
                    maxPostulaciones.HasValue && maxPostulaciones.Value > 0 ? maxPostulaciones.Value : (object)DBNull.Value);
                await _context.Database.ExecuteSqlRawAsync(@"
                    IF COL_LENGTH('dbo.Vacantes', 'MaxPostulaciones') IS NOT NULL
                        UPDATE dbo.Vacantes SET MaxPostulaciones = @MaxP WHERE CveVacante = @Id;", pId, pMax);
            }
            catch { }
        }

        private static int? MapTurnoLaboral(string? value)
        {
            if (string.IsNullOrEmpty(value)) return 6;
            return value.ToLower() switch
            {
                "matutino" => 1,
                "vespertino" => 2,
                "nocturno" => 3,
                "mixto" => 4,
                string s when s.Contains("rolar") || s.Contains("rotar") => 5,
                "indistinto" => 6,
                _ => 6
            };
        }

        private static string UnmapTurnoLaboral(int? value)
        {
            return value switch
            {
                1 => "Matutino",
                2 => "Vespertino",
                3 => "Nocturno",
                4 => "Mixto",
                5 => "Rolar Turnos",
                6 => "Indistinto",
                _ => "Indistinto"
            };
        }

        private static int? MapCausaOrigen(string? value)
        {
            if (string.IsNullOrEmpty(value)) return 4;
            var val = value.ToLower();
            if (val.Contains("renuncia") || val.Contains("reposic")) return 1;
            if (val.Contains("producc") || val.Contains("temporales")) return 2;
            if (val.Contains("nueva") && val.Contains("empresa")) return 3;
            if (val.Contains("creaci") || val.Contains("nueva")) return 4;
            if (val.Contains("incapacidad") || val.Contains("jubilaci") || val.Contains("otra")) return 5;
            return 4;
        }

        private static string UnmapCausaOrigen(int? value)
        {
            return value switch
            {
                1 => "Vacante por Renuncia",
                2 => "Incremento de Producci\u00f3n",
                3 => "Empresa Nueva",
                4 => "Nueva Creaci\u00f3n",
                5 => "Otra",
                _ => "Nueva Creaci\u00f3n"
            };
        }

        private static int? MapExperienciaPuesto(string? value)
        {
            if (string.IsNullOrEmpty(value)) return 1;
            var val = value.ToLower();
            if (val.Contains("ninguna") || val.Contains("sin") || val.Contains("practic")) return 1;
            if (val.Contains("6") || val.Contains("6m")) return 2;
            if (val.Contains("1 - 2") || val.Contains("1-2")) return 3;
            if (val.Contains("2 - 5") || val.Contains("2-3")) return 4;
            if (val.Contains("mas") || val.Contains("m\u00e1s") || val.Contains("3 o")) return 5;
            return 1;
        }

        private static string UnmapExperienciaPuesto(int? value)
        {
            return value switch
            {
                1 => "Ninguna",
                2 => "6 meses - 1 a\u00f1o",
                3 => "1 - 2 a\u00f1os",
                4 => "2 - 5 a\u00f1os",
                5 => "M\u00e1s de 5 a\u00f1os",
                _ => "Ninguna"
            };
        }

        private static int? MapGenero(string? value)
        {
            if (string.IsNullOrEmpty(value)) return 3;
            return value.ToLower() switch
            {
                "masculino" => 1,
                "femenino" => 2,
                "indistinto" => 3,
                _ => 3
            };
        }

        private static string UnmapGenero(int? value)
        {
            return value switch
            {
                1 => "Masculino",
                2 => "Femenino",
                3 => "Indistinto",
                _ => "Indistinto"
            };
        }

        private static int? MapEdoCivil(string? value)
        {
            if (string.IsNullOrEmpty(value)) return 3;
            return value.ToLower() switch
            {
                "soltero" => 1,
                "casado" => 2,
                "indistinto" or "otro" => 3,
                _ => 3
            };
        }

        private static string UnmapEdoCivil(int? value)
        {
            return value switch
            {
                1 => "Soltero",
                2 => "Casado",
                3 => "Indistinto",
                _ => "Indistinto"
            };
        }

        private static int? MapLicenciaManejo(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return 3;
            var v = value.Trim().ToLowerInvariant();
            if (int.TryParse(v, out int numericId) && numericId >= 1 && numericId <= 16) return numericId;

            if (v.Contains("no requerida") || v.Contains("ninguna")) return 3;
            if (v.Contains("categoría a") || v.Contains("categoria a") || v.Contains("federal tipo a")) return 10;
            if (v.Contains("categoría b") || v.Contains("categoria b") || v.Contains("federal tipo b")) return 11;
            if (v.Contains("categoría c") || v.Contains("categoria c") || v.Contains("federal tipo c")) return 12;
            if (v.Contains("categoría d") || v.Contains("categoria d") || v.Contains("federal tipo d")) return 13;
            if (v.Contains("categoría e") || v.Contains("categoria e") || v.Contains("federal tipo e")) return 14;
            if (v.Contains("categoría f") || v.Contains("categoria f") || v.Contains("federal tipo f")) return 15;
            if (v.Contains("internacional")) return 16;
            if (v.Contains("federal")) return 1;
            if (v.Contains("automovilista") || v.Contains("tipo a")) return 4;
            if (v.Contains("motociclista") || v.Contains("tipo m") || v.Contains("tipo d")) return 5;
            if (v.Contains("chofer particular")) return 6;
            if (v.Contains("servicio público") || v.Contains("servicio publico") || v.Contains("tipo b")) return 7;
            if (v.Contains("carga local") || v.Contains("tipo c")) return 8;
            if (v.Contains("provisional") || v.Contains("menor")) return 9;
            if (v.Contains("estatal")) return 2;
            return 2;
        }

        private static string UnmapLicenciaManejo(int? value)
        {
            return value switch
            {
                1 => "Federal",
                2 => "Estatal",
                3 => "Ninguna",
                4 => "Automovilista (Particular / Tipo A)",
                5 => "Motociclista (Tipo M / D)",
                6 => "Chofer Particular",
                7 => "Chofer Servicio Público / Transporte (Tipo B)",
                8 => "Chofer de Carga Local (Tipo C)",
                9 => "Permiso Provisional (Menor de Edad)",
                10 => "Federal Tipo A (Pasajeros y Privado)",
                11 => "Federal Tipo B (Carga General y Especializada)",
                12 => "Federal Tipo C (2 o más Ejes, sin Mat. Pel.)",
                13 => "Federal Tipo D (Turismo / Chofer-Guía)",
                14 => "Federal Tipo E (Mat. Peligrosos / Doble Art.)",
                15 => "Federal Tipo F (Puertos y Aeropuertos)",
                16 => "Federal Internacional",
                _ => "Ninguna"
            };
        }

        private static int? MapCartilla(string? value)
        {
            if (string.IsNullOrEmpty(value)) return 3;
            return value.ToLower() switch
            {
                string s when s.Contains("liberada") => 1,
                string s when s.Contains("no") || s.Contains("tiene") => 3,
                _ => 3
            };
        }

        private static string UnmapCartilla(int? value)
        {
            return value switch
            {
                1 => "Liberada",
                3 => "No requerida",
                _ => "No requerida"
            };
        }

        private static short? MapComoEnteroSne(string? value)
        {
            if (string.IsNullOrEmpty(value)) return 5;
            var val = value.ToLower();
            if (val.Contains("radio") || val.Contains("tv")) return 1;
            if (val.Contains("cartel")) return 2;
            if (val.Contains("tele")) return 3;
            if (val.Contains("period")) return 4;
            if (val.Contains("red") || val.Contains("inter")) return 6;
            if (val.Contains("feria") || val.Contains("sne")) return 7;
            return 5;
        }

        private static string UnmapComoEnteroSne(short? value)
        {
            return value switch
            {
                1 => "Radio/TV",
                2 => "Otro",
                3 => "Radio/TV",
                4 => "Periódico",
                5 => "Otro",
                6 => "Redes Sociales",
                7 => "Feria de Empleo",
                _ => "Otro"
            };
        }

        private static int MapDiscapacidadStringToId(string value)
        {
            if (int.TryParse(value, out int id) && id > 0)
            {
                return id;
            }
            var val = value.ToLower();
            if (val.Contains("auditiv")) return 2;
            if (val.Contains("visual")) return 3;
            if (val.Contains("habla") || val.Contains("comunic")) return 4;
            if (val.Contains("motriz") || val.Contains("motor")) return 5;
            if (val.Contains("intel")) return 6;
            return 7;
        }

        private static string? TruncateStr(string? val, int maxLen)
        {
            if (string.IsNullOrEmpty(val)) return val;
            return val.Length > maxLen ? val.Substring(0, maxLen) : val;
        }

        private static string MapDiscapacidadIdToString(int id)
        {
            return id switch
            {
                2 => "Auditiva",
                3 => "Visual",
                4 => "Comunicaci\u00f3n (Habla)",
                5 => "Motriz",
                6 => "Intelectual",
                7 => "Mental",
                _ => "Ninguna"
            };
        }
    }
}
