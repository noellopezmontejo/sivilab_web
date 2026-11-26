using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;
using Sivilab.Core.Interfaces;
using Sivilab.Core.DTOs.Buet;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ValidacionController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly IBuetIntegrationService _buetService;

        public ValidacionController(SivilabDbContext context, IBuetIntegrationService buetService)
        {
            _context = context;
            _buetService = buetService;
        }

        public class ToggleVerificacionRequest
        {
            public bool Verificada { get; set; }
        }

        public class UpdateOfertaEstatusRequest
        {
            public int Estatus { get; set; }
            public bool? PublicarBUE { get; set; }
        }

        [HttpGet("resumen")]
        public async Task<IActionResult> GetResumenValidacion()
        {
            // 1. Vacantes activas y sujetas a validación (Estatus 1, 7, 8, null o PublicarBUE)
            var vacantes = await _context.Vacantes
                .Include(v => v.Empresa)
                .Where(v => v.Estatus == 1 || v.Estatus == 7 || v.Estatus == 8 || v.Estatus == null || v.PublicarBUE == true)
                .OrderByDescending(v => v.Fecha ?? v.Fecha_dt)
                .ThenByDescending(v => v.CveVacante)
                .Take(1000)
                .Select(v => new
                {
                    id = v.CveVacante,
                    cveVacante = v.CveVacante,
                    noVacante = !string.IsNullOrWhiteSpace(v.NoVacante) ? v.NoVacante : $"VAC-{v.CveVacante}",
                    folioSIISNE = !string.IsNullOrWhiteSpace(v.FolioSIISNE) ? v.FolioSIISNE : (!string.IsNullOrWhiteSpace(v.NoVacante) ? v.NoVacante : $"VAC-{v.CveVacante}"),
                    puestoOfrecido = v.PuestoOfrecido ?? "",
                    salario = v.Salario ?? 0,
                    noPlazas = v.NoPlazas ?? 1,
                    cveEscolaridadMin = v.CveEscolaridadMin,
                    actividades = v.Actividades ?? "",
                    habilidades = v.Habilidades ?? "",
                    diasLaboralesTipo = v.DiasLaboralesTipo ?? "",
                    aclaracionesHorario = v.AclaracionesHorario ?? "",
                    estatus = v.Estatus ?? 1,
                    publicarBUE = v.PublicarBUE,
                    cveEmpresa = v.CveEmpresa,
                    empresaNombre = v.Empresa != null ? (v.Empresa.Nombre ?? "") : "",
                    empresaRfc = v.Empresa != null ? (v.Empresa.RFC ?? "") : "",
                    empresaFolioSIISNE = v.Empresa != null ? (v.Empresa.FolioSIISNE ?? "") : "",
                    empresaVerificada = v.Empresa != null && v.Empresa.PublicarBUE,
                    prestacionesLey = v.PrestacionesLey == 1,
                    fecha = v.Fecha ?? v.Fecha_dt
                })
                .ToListAsync();

            // 2. IDs de empresas que tienen vacantes activas encontradas
            var empIdsConVacantes = vacantes.Where(v => v.cveEmpresa.HasValue).Select(v => v.cveEmpresa!.Value).Distinct().ToList();

            // 3. Empresas: aquellas con vacantes activas o verificadas para BUET
            var empresas = await _context.Empresas
                .Where(e => empIdsConVacantes.Contains(e.CveEmpresa) || e.PublicarBUE == true)
                .OrderByDescending(e => e.CveEmpresa)
                .Take(1000)
                .Select(e => new
                {
                    id = e.CveEmpresa,
                    cveEmpresa = e.CveEmpresa,
                    nombre = e.Nombre ?? "",
                    rfc = e.RFC ?? "",
                    email = e.Email ?? "",
                    telefono = e.Telefono ?? "",
                    codigoPostal = e.CodigoPostal ?? "",
                    direccion = e.Direccion ?? "",
                    numExterior = e.NumExterior ?? "",
                    cveEstados = e.CveEstados,
                    cveMunicipios = e.CveMunicipios,
                    cveLocalidad = e.CveLocalidad,
                    cveActividad = e.CveActividad,
                    cveNoTrab = e.CveNoTrab,
                    psServicio = e.PSServicio ?? "",
                    puestoPSS = e.PuestoPSS ?? "",
                    entrevistador = e.Entrevistador ?? "",
                    puestoEntr = e.PuestoEntr ?? "",
                    horarioEntr = e.HorarioEntr ?? "",
                    diaEntr = e.DiaEntr ?? "",
                    folioSIISNE = e.FolioSIISNE ?? "",
                    noEmpresa = e.NoEmpresa ?? "",
                    publicarBUE = e.PublicarBUE,
                    totalVacantes = e.Vacantes.Count,
                    totalVacantesVigentes = e.Vacantes.Count(v => v.Estatus == 1 || v.Estatus == 8 || v.Estatus == 7 || v.Estatus == null),
                    totalVacantesVerificadas = e.Vacantes.Count(v => v.Estatus == 8 || v.PublicarBUE)
                })
                .ToListAsync();

            // 4. Candidatos (Solicitantes)
            var candidatos = await _context.Solicitantes
                .OrderByDescending(s => s.CveSolicitante)
                .Take(500)
                .Select(s => new
                {
                    id = s.CveSolicitante,
                    cveSolicitante = s.CveSolicitante,
                    folioSILAP = s.FolioSiisne ?? s.Folio ?? "",
                    nombre = s.Nombre ?? "",
                    paterno = s.Paterno ?? "",
                    materno = s.Materno ?? "",
                    nombreCompleto = ((s.Nombre ?? "") + " " + (s.Paterno ?? "") + " " + (s.Materno ?? "")).Trim(),
                    curp = s.Curp ?? "",
                    rfc = s.Rfc ?? "",
                    email = s.Email ?? "",
                    telefono = s.Telefono ?? "",
                    direccion = s.Direccion ?? "",
                    cp = s.Cp,
                    cveOcupacion = s.CveOcupacion ?? "",
                    cveEscolaridad = s.CveEscolaridad,
                    noCandidato = s.NoCandidato ?? "",
                    publicarBUE = s.PublicarBUE,
                    estatus = s.Estatus ?? "A",
                    fechaAlta = s.Fecha_Alta
                })
                .ToListAsync();

            var totalEmpresas = empresas.Count;
            var empresasVerificadas = empresas.Count(e => e.publicarBUE);
            var totalVacantes = vacantes.Count;
            var vacantesVerificadas = vacantes.Count(v => v.estatus == 8 || v.publicarBUE);
            var vacantesSoloColocacion = vacantes.Count(v => v.estatus == 7);
            var totalCandidatos = candidatos.Count;
            var candidatosVerificados = candidatos.Count(c => c.publicarBUE);

            return Ok(new
            {
                empresas,
                vacantes,
                candidatos,
                metricas = new
                {
                    totalEmpresas,
                    empresasVerificadas,
                    empresasPendientes = totalEmpresas - empresasVerificadas,
                    porcentajeEmpresasVerificadas = totalEmpresas > 0 ? (int)Math.Round((double)empresasVerificadas * 100 / totalEmpresas) : 0,

                    totalVacantes,
                    vacantesVerificadas,
                    vacantesSoloColocacion,
                    vacantesVigentes = vacantes.Count(v => v.estatus == 1),
                    vacantesPendientes = totalVacantes - vacantesVerificadas,
                    porcentajeVacantesVerificadas = totalVacantes > 0 ? (int)Math.Round((double)vacantesVerificadas * 100 / totalVacantes) : 0,

                    totalCandidatos,
                    candidatosVerificados,
                    candidatosPendientes = totalCandidatos - candidatosVerificados,
                    porcentajeCandidatosVerificados = totalCandidatos > 0 ? (int)Math.Round((double)candidatosVerificados * 100 / totalCandidatos) : 0
                }
            });
        }

        [HttpPut("empresa/{id}/verificar")]
        public async Task<IActionResult> ToggleVerificarEmpresa(int id, [FromBody] ToggleVerificacionRequest request)
        {
            var empresa = await _context.Empresas.FirstOrDefaultAsync(e => e.CveEmpresa == id);
            if (empresa == null) return NotFound(new { error = "Empresa no encontrada." });

            empresa.PublicarBUE = request.Verificada;
            await _context.SaveChangesAsync();

            int idBuzon = 0;
            BuetEnvioResultadoDto? envioMicroservicio = null;

            if (request.Verificada)
            {
                idBuzon = await _buetService.RegistrarEmpresaEnBuzonAsync(empresa);
                envioMicroservicio = await _buetService.EnviarEmpresaDirectaAlMicroservicioAsync(empresa.CveEmpresa);
            }

            return Ok(new 
            { 
                success = true, 
                verificada = empresa.PublicarBUE, 
                idBuzon,
                envioMicroservicio,
                message = request.Verificada 
                    ? (envioMicroservicio?.Exitoso == true 
                        ? $"Empresa verificada y entregada al Microservicio BUET (Evento #{envioMicroservicio.RemoteId})." 
                        : $"Empresa verificada en SIVILAB. {envioMicroservicio?.Mensaje}")
                    : "Verificación de empresa revocada." 
            });
        }

        [HttpPost("empresa/{id}/enviar-microservicio")]
        public async Task<IActionResult> EnviarEmpresaAlMicroservicio(int id)
        {
            var resultado = await _buetService.EnviarEmpresaDirectaAlMicroservicioAsync(id);
            return Ok(resultado);
        }

        [HttpPost("vacante/{id}/enviar-microservicio")]
        public async Task<IActionResult> EnviarVacanteAlMicroservicio(int id)
        {
            var resultado = await _buetService.EnviarVacanteDirectaAlMicroservicioAsync(id);
            return Ok(resultado);
        }

        [HttpPost("candidato/{id}/enviar-microservicio")]
        public async Task<IActionResult> EnviarCandidatoAlMicroservicio(int id)
        {
            var resultado = await _buetService.EnviarCandidatoDirectoAlMicroservicioAsync(id);
            return Ok(resultado);
        }

        [HttpPost("postulacion/{id}/enviar-microservicio")]
        public async Task<IActionResult> EnviarPostulacionAlMicroservicio(int id, [FromQuery] string? estatus = null, [FromQuery] string? motivoRechazo = null)
        {
            var resultado = await _buetService.EnviarEstadoPostulacionAlMicroservicioAsync(id, estatus, motivoRechazo);
            return Ok(resultado);
        }

        [HttpPut("vacante/{id}/estatus")]
        public async Task<IActionResult> UpdateOfertaEstatus(int id, [FromBody] UpdateOfertaEstatusRequest request)
        {
            var vacante = await _context.Vacantes.Include(v => v.Empresa).FirstOrDefaultAsync(v => v.CveVacante == id);
            if (vacante == null) return NotFound(new { error = "Oferta de empleo no encontrada." });

            bool debePublicarBUE = request.Estatus == 8 || (request.PublicarBUE.HasValue && request.PublicarBUE.Value);

            if (debePublicarBUE && vacante.Empresa != null && !vacante.Empresa.PublicarBUE)
            {
                vacante.Empresa.PublicarBUE = true;
                await _buetService.RegistrarEmpresaEnBuzonAsync(vacante.Empresa);
            }

            vacante.Estatus = request.Estatus;
            if (request.PublicarBUE.HasValue)
            {
                vacante.PublicarBUE = request.PublicarBUE.Value;
            }
            else if (request.Estatus == 8)
            {
                vacante.PublicarBUE = true;
            }

            await _context.SaveChangesAsync();

            int idBuzon = 0;
            if (vacante.PublicarBUE)
            {
                idBuzon = await _buetService.RegistrarVacanteEnBuzonAsync(vacante);
            }

            return Ok(new
            {
                success = true,
                estatus = vacante.Estatus,
                publicarBUE = vacante.PublicarBUE,
                idBuzon,
                message = request.Estatus == 8 
                    ? "Oferta de empleo Verificada con Sello Oficial y enviada al Buzón BUET." 
                    : request.Estatus == 7 
                        ? "Oferta marcada como Solo para Colocación." 
                        : "Estatus de oferta actualizado."
            });
        }

        [HttpPut("candidato/{id}/verificar")]
        public async Task<IActionResult> ToggleVerificarCandidato(int id, [FromBody] ToggleVerificacionRequest request)
        {
            var solicitante = await _context.Solicitantes.FirstOrDefaultAsync(s => s.CveSolicitante == id);
            if (solicitante == null) return NotFound(new { error = "Candidato no encontrado." });

            solicitante.PublicarBUE = request.Verificada;
            await _context.SaveChangesAsync();

            int idBuzon = 0;
            if (request.Verificada)
            {
                idBuzon = await _buetService.RegistrarSolicitanteEnBuzonAsync(solicitante);
            }

            return Ok(new 
            { 
                success = true, 
                verificada = solicitante.PublicarBUE, 
                idBuzon,
                message = request.Verificada 
                    ? "Candidato verificado oficialmente y enviado al Buzón BUET para interoperabilidad." 
                    : "Verificación de candidato revocada." 
            });
        }
    }
}
