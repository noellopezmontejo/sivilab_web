using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Infrastructure.Data;
using Sivilab.Core.Entities;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/catalogos")]
    public class CatalogosOcupacionController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public CatalogosOcupacionController(SivilabDbContext context)
        {
            _context = context;
        }

        [HttpGet("clasificacion-ocupaciones")]
        public async Task<IActionResult> GetClasificacionOcupaciones()
        {
            var data = await _context.CatClasificacionOcupacion
                .OrderBy(c => c.DescripcionClasificacion)
                .Select(c => new {
                    id = c.CveClasificacion,
                    descripcion = c.DescripcionClasificacion
                })
                .ToListAsync();
            return Ok(data);
        }

        [HttpGet("detalle-ocupaciones/{cveClasificacion}")]
        public async Task<IActionResult> GetDetalleOcupaciones(int cveClasificacion)
        {
            var query = _context.DetalleClasificacionOcupacion.AsQueryable();
            if (cveClasificacion > 0)
            {
                query = query.Where(d => d.CveClasificacion == cveClasificacion);
            }

            var data = await query
                .OrderBy(d => d.Descripcion)
                .Select(d => new {
                    id = d.CveDetalleClasificacion,
                    descripcion = d.Descripcion,
                    cveClasificacion = d.CveClasificacion
                })
                .ToListAsync();
            return Ok(data);
        }

        [HttpGet("ocupaciones/{cveOcupacion}/sugerencias")]
        public async Task<IActionResult> GetSugerenciasOcupacion(decimal cveOcupacion, [FromQuery] string? query = null)
        {
            var dicc = await _context.DiccionarioOcupacion
                .FirstOrDefaultAsync(d => d.CveOcupacion == cveOcupacion);

            if (dicc == null)
            {
                if (!string.IsNullOrWhiteSpace(query))
                {
                    // Aprendizaje dinámico: si no existe, lo generamos a partir del query (lo que el usuario tipeó)
                    dicc = GenerarSugerenciaAlgoritmica(cveOcupacion, query);
                    _context.DiccionarioOcupacion.Add(dicc);
                    await _context.SaveChangesAsync();
                }
                else
                {
                    // Devolvemos 200 con campos vacíos o null para que el frontend no falle si no hay sugerencias y no mandó query
                    return Ok(new {
                        puestosInclusivos = (string?)null,
                        denominacionesNeutras = (string?)null,
                        descripcionActividades = (string?)null
                    });
                }
            }

            return Ok(new {
                puestosInclusivos = dicc.PuestosInclusivos,
                denominacionesNeutras = dicc.DenominacionesNeutras,
                descripcionActividades = dicc.DescripcionActividades
            });
        }

        [HttpPost("seed-diccionario")]
        public async Task<IActionResult> SeedDiccionario()
        {
            var ocupaciones = await _context.DetalleClasificacionOcupacion.ToListAsync();
            int agregados = 0;

            var plantillas = new List<(string palabraClave, string inclusivo, string neutro, string actividades)>
            {
                ("Director", "Director / Directora", "Dirección", "Dirigir, planificar y coordinar las actividades generales de la organización o departamento. Tomar decisiones estratégicas y gestionar recursos."),
                ("Cajer", "Cajero / Cajera", "Personal de Cajas", "Atender cobros y pagos, cuadrar caja, y proveer atención directa al cliente en el punto de venta."),
                ("Maestr", "Maestro / Maestra", "Personal Docente", "Impartir clases, planificar planes de estudio, evaluar a los estudiantes y fomentar un entorno de aprendizaje positivo."),
                ("Educador", "Educador / Educadora", "Personal Educativo", "Facilitación del aprendizaje, diseño de materiales educativos y seguimiento del desarrollo de los estudiantes."),
                ("Intendente", "Intendente / Personal de Limpieza", "Personal de Limpieza y Mantenimiento", "Realizar la limpieza de instalaciones, mantenimiento básico y asegurar el orden en los espacios de trabajo."),
                ("Secretari", "Secretario / Secretaria", "Asistencia Administrativa", "Gestión de agenda, atención telefónica, redacción de documentos y apoyo administrativo en general."),
                ("Enfermer", "Enfermero / Enfermera", "Personal de Enfermería", "Brindar cuidados a pacientes, administrar medicamentos y asistir a médicos en procedimientos de salud."),
                ("Ingenier", "Ingeniero / Ingeniera", "Personal de Ingeniería", "Diseño, desarrollo y optimización de sistemas, proyectos o estructuras según la especialidad."),
                ("Vendedor", "Vendedor / Vendedora", "Personal de Ventas", "Atender a clientes, promover productos o servicios, cerrar ventas y dar seguimiento post-venta."),
                ("Desarrollador", "Desarrollador / Desarrolladora", "Personal de Desarrollo de Software", "Escribir, depurar y mantener el código fuente de aplicaciones y sistemas de software."),
                ("Programador", "Programador / Programadora", "Personal de Programación", "Escribir, depurar y mantener el código fuente de aplicaciones y sistemas de software."),
                ("Soporte", "Especialista de Soporte", "Personal de Soporte Técnico", "Brindar asistencia técnica a usuarios, resolver problemas de hardware y software, y mantener la infraestructura tecnológica."),
                ("Sistemas", "Analista de Sistemas", "Personal de Análisis de Sistemas", "Analizar requisitos, diseñar y evaluar sistemas informáticos para mejorar la eficiencia organizacional.")
            };

            foreach (var o in ocupaciones)
            {
                if (o.Descripcion == null) continue;

                // Solo agregar si no existe ya en el diccionario
                var existe = await _context.DiccionarioOcupacion.AnyAsync(d => d.CveOcupacion == o.CveDetalleClasificacion);
                if (existe) continue;

                bool encontrado = false;
                foreach (var p in plantillas)
                {
                    if (o.Descripcion.Contains(p.palabraClave, StringComparison.OrdinalIgnoreCase))
                    {
                        var nuevoDiccionario = new DiccionarioOcupacion
                        {
                            CveOcupacion = o.CveDetalleClasificacion, // Asignamos el ID correcto de la tabla de detalle
                            PuestosInclusivos = p.inclusivo,
                            DenominacionesNeutras = p.neutro,
                            DescripcionActividades = p.actividades
                        };
                        _context.DiccionarioOcupacion.Add(nuevoDiccionario);
                        agregados++;
                        encontrado = true;
                        break; // Solo tomar la primera coincidencia
                    }
                }
                
                if (!encontrado)
                {
                    var generado = GenerarSugerenciaAlgoritmica(o.CveDetalleClasificacion, o.Descripcion);
                    _context.DiccionarioOcupacion.Add(generado);
                    agregados++;
                }
            }

            await _context.SaveChangesAsync();

            return Ok(new { message = $"Seeding completado. Se agregaron {agregados} nuevos registros al diccionario usando DetalleClasificacionOcupacion." });
        }

        private DiccionarioOcupacion GenerarSugerenciaAlgoritmica(decimal idOcupacion, string descripcion)
        {
            string inclusivo = descripcion;
            string neutra = $"Personal de {descripcion}";
            string actividades = $"Realizar las funciones y tareas inherentes al área de {descripcion}.";

            var words = descripcion.Split(new[] { ' ', ',', '.', ';' }, StringSplitOptions.RemoveEmptyEntries);
            if (words.Length > 0)
            {
                var firstWord = words[0];
                if (firstWord.EndsWith("or", StringComparison.OrdinalIgnoreCase) || firstWord.EndsWith("ón", StringComparison.OrdinalIgnoreCase))
                {
                    inclusivo = $"{firstWord} / {firstWord}a " + string.Join(" ", words.Skip(1));
                }
                else if (firstWord.EndsWith("ero", StringComparison.OrdinalIgnoreCase) ||
                         firstWord.EndsWith("ario", StringComparison.OrdinalIgnoreCase) ||
                         firstWord.EndsWith("ico", StringComparison.OrdinalIgnoreCase) ||
                         firstWord.EndsWith("ogo", StringComparison.OrdinalIgnoreCase) ||
                         firstWord.EndsWith("ado", StringComparison.OrdinalIgnoreCase))
                {
                    var baseWord = firstWord.Substring(0, firstWord.Length - 1);
                    inclusivo = $"{firstWord} / {baseWord}a " + string.Join(" ", words.Skip(1));
                }
            }

            return new DiccionarioOcupacion
            {
                CveOcupacion = idOcupacion,
                PuestosInclusivos = inclusivo.Trim(),
                DenominacionesNeutras = neutra,
                DescripcionActividades = actividades
            };
        }
    }
}
