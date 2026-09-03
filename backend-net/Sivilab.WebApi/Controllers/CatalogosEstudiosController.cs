using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/catalogos")]
    public class CatalogosEstudiosController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public CatalogosEstudiosController(SivilabDbContext context)
        {
            _context = context;
        }

        [HttpGet("escolaridades")]
        public async Task<IActionResult> GetEscolaridades()
        {
            await EnsureCatEscolaridadSeededAsync();

            var lista = await _context.CatEscolaridades
                .OrderBy(e => e.CveEscolaridad)
                .Select(e => new
                {
                    cveEscolaridad = e.CveEscolaridad,
                    id = e.CveEscolaridad,
                    descripcion = e.Descripcion
                })
                .ToListAsync();

            return Ok(lista);
        }

        private async Task EnsureCatEscolaridadSeededAsync()
        {
            var defaultList = new List<CatEscolaridad>
            {
                new CatEscolaridad { CveEscolaridad = 1, Descripcion = "Sabe Leer y Escribir" },
                new CatEscolaridad { CveEscolaridad = 2, Descripcion = "Primaria" },
                new CatEscolaridad { CveEscolaridad = 3, Descripcion = "Secundaria" },
                new CatEscolaridad { CveEscolaridad = 4, Descripcion = "Preparatoria / Bachillerato" },
                new CatEscolaridad { CveEscolaridad = 5, Descripcion = "Carrera Técnica" },
                new CatEscolaridad { CveEscolaridad = 6, Descripcion = "Licenciatura / Profesional" },
                new CatEscolaridad { CveEscolaridad = 7, Descripcion = "Maestría" },
                new CatEscolaridad { CveEscolaridad = 8, Descripcion = "Doctorado" }
            };

            bool changed = false;
            foreach (var item in defaultList)
            {
                var existing = await _context.CatEscolaridades.FindAsync(item.CveEscolaridad);
                if (existing == null)
                {
                    _context.CatEscolaridades.Add(item);
                    changed = true;
                }
                else if (existing.Descripcion != item.Descripcion)
                {
                    existing.Descripcion = item.Descripcion;
                    changed = true;
                }
            }
            if (changed)
            {
                await _context.SaveChangesAsync();
            }
        }

        [HttpGet("escolaridad-primera-infancia")]
        public async Task<IActionResult> GetEscolaridadPrimeraInfancia()
        {
            var lista = await _context.CatEscolaridadPrimeraInfancia
                .OrderBy(e => e.CveEscolaridad)
                .Select(e => new
                {
                    id = e.CveEscolaridad,
                    descripcion = e.Descripcion
                })
                .ToListAsync();

            return Ok(lista);
        }

        [HttpGet("grupos-ae")]
        public async Task<IActionResult> GetGruposAE()
        {
            var lista = await _context.CatGrupoAE
                .OrderBy(g => g.CveGrupoAE)
                .Select(g => new
                {
                    cveGrupoAE = g.CveGrupoAE,
                    cveTipoAE = g.CveTipoAE,
                    descripcion = g.Descripcion
                })
                .ToListAsync();

            return Ok(lista);
        }

        [HttpGet("tipos-ae")]
        public async Task<IActionResult> GetTiposAE()
        {
            var lista = await _context.CatTipoAE
                .OrderBy(t => t.CveTipoAE)
                .Select(t => new
                {
                    cveTipoAE = t.CveTipoAE,
                    descripcion = t.Descripcion
                })
                .ToListAsync();

            return Ok(lista);
        }

        [HttpGet("discapacidades")]
        public async Task<IActionResult> GetDiscapacidades()
        {
            var lista = await _context.CatDiscapacidad
                .OrderBy(d => d.CveDiscapacidad)
                .Select(d => new
                {
                    cveDiscapacidad = d.CveDiscapacidad,
                    descripcion = d.Descripcion
                })
                .ToListAsync();

            return Ok(lista);
        }

        [HttpGet("escuelas")]
        public async Task<IActionResult> GetEscuelas()
        {
            var escuelas = await _context.CatEscuelas
                .OrderBy(e => e.Abreviatura)
                .ThenBy(e => e.Descripcion)
                .Select(e => new
                {
                    id = e.CveEscuela,
                    nombre = e.Descripcion,
                    abreviatura = e.Abreviatura ?? e.Descripcion
                })
                .ToListAsync();

            if (!escuelas.Any())
            {
                // Auto seed initial escuelas if database is empty
                await SeedEscuelasAndCarrerasAsync();
                escuelas = await _context.CatEscuelas
                    .OrderBy(e => e.Abreviatura)
                    .ThenBy(e => e.Descripcion)
                    .Select(e => new
                    {
                        id = e.CveEscuela,
                        nombre = e.Descripcion,
                        abreviatura = e.Abreviatura ?? e.Descripcion
                    })
                    .ToListAsync();
            }

            return Ok(escuelas);
        }

        [HttpGet("carreras")]
        public async Task<IActionResult> GetCarreras([FromQuery] int? cveEscuela = null)
        {
            if (!_context.CatCarreras.Any())
            {
                await SeedEscuelasAndCarrerasAsync();
            }

            if (cveEscuela.HasValue && cveEscuela.Value > 0)
            {
                var carreraIds = await _context.CatEscyCarr
                    .Where(ec => ec.CveEscuela == cveEscuela.Value)
                    .Select(ec => ec.CveCarrera)
                    .ToListAsync();

                if (carreraIds.Any())
                {
                    var carrerasPorEscuela = await _context.CatCarreras
                        .Where(c => carreraIds.Contains(c.CveCarrera))
                        .OrderBy(c => c.Descripcion)
                        .Select(c => new
                        {
                            id = c.CveCarrera,
                            nombre = c.Descripcion
                        })
                        .ToListAsync();

                    return Ok(carrerasPorEscuela);
                }
            }

            // Fallback / Return all careers
            var todasCarreras = await _context.CatCarreras
                .OrderBy(c => c.Descripcion)
                .Select(c => new
                {
                    id = c.CveCarrera,
                    nombre = c.Descripcion
                })
                .ToListAsync();

            return Ok(todasCarreras);
        }

        private async Task SeedEscuelasAndCarrerasAsync()
        {
            if (!_context.CatEscuelas.Any())
            {
                var escuelasSeed = new List<CatEscuela>
                {
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Nacional Autónoma de México", Abreviatura = "UNAM" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Instituto Politécnico Nacional", Abreviatura = "IPN" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Autónoma Metropolitana", Abreviatura = "UAM" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Instituto Tecnológico y de Estudios Superiores de Monterrey", Abreviatura = "ITESM / Tec de Monterrey" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad de Guadalajara", Abreviatura = "UDG" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Autónoma de Nuevo León", Abreviatura = "UANL" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Instituto Tecnológico Autónomo de México", Abreviatura = "ITAM" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Iberoamericana", Abreviatura = "IBERO" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Anáhuac", Abreviatura = "ANÁHUAC" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Autónoma del Estado de México", Abreviatura = "UAEMEX" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Benemérita Universidad Autónoma de Puebla", Abreviatura = "BUAP" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Veracruzana", Abreviatura = "UV" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Autónoma de Chiapas", Abreviatura = "UNACH" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad de Ciencias y Artes de Chiapas", Abreviatura = "UNICACH" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Tecnológico Nacional de México", Abreviatura = "TecNM" },
                    new CatEscuela { CveEscolaridad = 6, Descripcion = "Universidad Autónoma de Baja California", Abreviatura = "UABC" }
                };
                await _context.CatEscuelas.AddRangeAsync(escuelasSeed);
                await _context.SaveChangesAsync();
            }

            if (!_context.CatCarreras.Any())
            {
                var carrerasSeed = new List<CatCarrera>
                {
                    new CatCarrera { Descripcion = "Ingeniería en Sistemas Computacionales / Computación", Nivel = 6 },
                    new CatCarrera { Descripcion = "Medicina Cirujano / Médico Cirujano", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Derecho", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Administración de Empresas", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Contaduría Pública y Finanzas", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Psicología", Nivel = 6 },
                    new CatCarrera { Descripcion = "Arquitectura y Diseño Urbano", Nivel = 6 },
                    new CatCarrera { Descripcion = "Ingeniería Industrial y de Sistemas", Nivel = 6 },
                    new CatCarrera { Descripcion = "Ingeniería Mecatrónica y Robótica", Nivel = 6 },
                    new CatCarrera { Descripcion = "Ingeniería Civil", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Relaciones Internacionales", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Mercadotecnia y Comercio Internacional", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Odontología / Estomatología", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Ciencias de la Comunicación", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Gastronomía y Turismo", Nivel = 6 },
                    new CatCarrera { Descripcion = "Ingeniería en Electrónica y Telecomunicaciones", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Pedagogía y Ciencias de la Educación", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Enfermería", Nivel = 6 },
                    new CatCarrera { Descripcion = "Licenciatura en Diseño Gráfico y Digital", Nivel = 6 },
                    new CatCarrera { Descripcion = "Químico Farmacéutico Biólogo (QFB) / Biología", Nivel = 6 }
                };
                await _context.CatCarreras.AddRangeAsync(carrerasSeed);
                await _context.SaveChangesAsync();
            }

            if (!_context.CatEscyCarr.Any())
            {
                var escList = await _context.CatEscuelas.ToListAsync();
                var carList = await _context.CatCarreras.ToListAsync();

                var rels = new List<CatEscyCarr>();
                foreach (var esc in escList)
                {
                    // Relate each school to relevant careers
                    foreach (var car in carList)
                    {
                        rels.Add(new CatEscyCarr { CveEscuela = esc.CveEscuela, CveCarrera = car.CveCarrera });
                    }
                }
                await _context.CatEscyCarr.AddRangeAsync(rels);
                await _context.SaveChangesAsync();
            }
        }

        // =====================================================================
        // ENDPOINTS ADMINISTRATIVOS (CRUD ESCUELAS Y CARRERAS)
        // =====================================================================

        [HttpPost("admin/escuelas")]
        public async Task<IActionResult> CreateEscuela([FromBody] SaveEscuelaDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Descripcion))
            {
                return BadRequest("La descripción de la escuela es obligatoria.");
            }

            var escuela = new CatEscuela
            {
                Descripcion = dto.Descripcion.Trim(),
                Abreviatura = string.IsNullOrWhiteSpace(dto.Abreviatura) ? dto.Descripcion.Trim() : dto.Abreviatura.Trim(),
                CveEscolaridad = dto.CveEscolaridad ?? 6
            };

            _context.CatEscuelas.Add(escuela);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = escuela.CveEscuela,
                nombre = escuela.Descripcion,
                abreviatura = escuela.Abreviatura
            });
        }

        [HttpPut("admin/escuelas/{id}")]
        public async Task<IActionResult> UpdateEscuela(int id, [FromBody] SaveEscuelaDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Descripcion))
            {
                return BadRequest("La descripción de la escuela es obligatoria.");
            }

            var escuela = await _context.CatEscuelas.FindAsync(id);
            if (escuela == null)
            {
                return NotFound("La escuela especificada no existe.");
            }

            escuela.Descripcion = dto.Descripcion.Trim();
            if (!string.IsNullOrWhiteSpace(dto.Abreviatura))
            {
                escuela.Abreviatura = dto.Abreviatura.Trim();
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = escuela.CveEscuela,
                nombre = escuela.Descripcion,
                abreviatura = escuela.Abreviatura
            });
        }

        [HttpDelete("admin/escuelas/{id}")]
        public async Task<IActionResult> DeleteEscuela(int id)
        {
            var escuela = await _context.CatEscuelas.FindAsync(id);
            if (escuela == null)
            {
                return NotFound("La escuela no existe.");
            }

            // Remove relations in CatEscyCarr first
            var rels = await _context.CatEscyCarr.Where(ec => ec.CveEscuela == id).ToListAsync();
            if (rels.Any())
            {
                _context.CatEscyCarr.RemoveRange(rels);
            }

            _context.CatEscuelas.Remove(escuela);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Escuela eliminada exitosamente." });
        }

        [HttpPost("admin/carreras")]
        public async Task<IActionResult> CreateCarrera([FromBody] SaveCarreraDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Descripcion))
            {
                return BadRequest("La descripción de la carrera es obligatoria.");
            }

            var carrera = new CatCarrera
            {
                Descripcion = dto.Descripcion.Trim(),
                Nivel = dto.Nivel ?? 6
            };

            _context.CatCarreras.Add(carrera);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = carrera.CveCarrera,
                nombre = carrera.Descripcion
            });
        }

        [HttpPut("admin/carreras/{id}")]
        public async Task<IActionResult> UpdateCarrera(int id, [FromBody] SaveCarreraDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Descripcion))
            {
                return BadRequest("La descripción de la carrera es obligatoria.");
            }

            var carrera = await _context.CatCarreras.FindAsync(id);
            if (carrera == null)
            {
                return NotFound("La carrera especificada no existe.");
            }

            carrera.Descripcion = dto.Descripcion.Trim();
            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = carrera.CveCarrera,
                nombre = carrera.Descripcion
            });
        }

        [HttpDelete("admin/carreras/{id}")]
        public async Task<IActionResult> DeleteCarrera(int id)
        {
            var carrera = await _context.CatCarreras.FindAsync(id);
            if (carrera == null)
            {
                return NotFound("La carrera no existe.");
            }

            // Remove relations in CatEscyCarr first
            var rels = await _context.CatEscyCarr.Where(ec => ec.CveCarrera == id).ToListAsync();
            if (rels.Any())
            {
                _context.CatEscyCarr.RemoveRange(rels);
            }

            _context.CatCarreras.Remove(carrera);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Carrera eliminada exitosamente." });
        }

        [HttpGet("admin/escuelas/{id}/carreras")]
        public async Task<IActionResult> GetEscuelaCarreraIds(int id)
        {
            var carreraIds = await _context.CatEscyCarr
                .Where(ec => ec.CveEscuela == id)
                .Select(ec => ec.CveCarrera)
                .ToListAsync();

            return Ok(carreraIds);
        }

        [HttpPost("admin/escuelas/{id}/carreras")]
        public async Task<IActionResult> SyncEscuelaCarreras(int id, [FromBody] SyncEscuelaCarrerasDto dto)
        {
            var escuela = await _context.CatEscuelas.FindAsync(id);
            if (escuela == null)
            {
                return NotFound("La escuela no existe.");
            }

            var existingRels = await _context.CatEscyCarr.Where(ec => ec.CveEscuela == id).ToListAsync();
            if (existingRels.Any())
            {
                _context.CatEscyCarr.RemoveRange(existingRels);
            }

            if (dto != null && dto.CarreraIds != null && dto.CarreraIds.Any())
            {
                var newRels = dto.CarreraIds
                    .Distinct()
                    .Select(cId => new CatEscyCarr { CveEscuela = id, CveCarrera = cId })
                    .ToList();
                await _context.CatEscyCarr.AddRangeAsync(newRels);
            }

            await _context.SaveChangesAsync();

            return Ok(new { message = "Carreras vinculadas exitosamente a la escuela." });
        }
    }

    public class SaveEscuelaDto
    {
        public string Descripcion { get; set; } = string.Empty;
        public string? Abreviatura { get; set; }
        public int? CveEscolaridad { get; set; } = 6;
    }

    public class SaveCarreraDto
    {
        public string Descripcion { get; set; } = string.Empty;
        public short? Nivel { get; set; } = 6;
    }

    public class SyncEscuelaCarrerasDto
    {
        public List<int> CarreraIds { get; set; } = new List<int>();
    }
}
