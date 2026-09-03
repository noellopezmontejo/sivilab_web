using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/catalogos/ubicacion")]
    public class CatalogosUbicacionController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public CatalogosUbicacionController(SivilabDbContext context)
        {
            _context = context;
        }

        [HttpGet("paises")]
        public async Task<IActionResult> GetPaises()
        {
            var list = await _context.Paises
                .OrderBy(p => p.Descripcion)
                .Select(p => new { code = p.c_PaisVal, nombre = p.Descripcion })
                .ToListAsync();
            return Ok(list);
        }

        [HttpGet("estados")]
        public async Task<IActionResult> GetEstados([FromQuery] string? pais = null)
        {
            var query = _context.Estados.AsQueryable();
            if (!string.IsNullOrEmpty(pais))
            {
                query = query.Where(e => e.c_PaisVal == pais);
            }
            var rawList = await query.OrderBy(e => e.Descripcion).ToListAsync();
            var list = rawList.Select(e => new {
                id = int.TryParse(e.c_EstadoVal, out int stId) ? stId : e.Id,
                code = e.c_EstadoVal,
                nombre = e.Descripcion,
                pais = e.c_PaisVal
            }).ToList();
            return Ok(list);
        }

        [HttpGet("municipios")]
        public async Task<IActionResult> GetMunicipios([FromQuery] string? estado = null)
        {
            var query = _context.Municipios.AsQueryable();
            if (!string.IsNullOrEmpty(estado))
            {
                string paddedEstado = estado.PadLeft(2, '0');
                if (int.TryParse(estado, out int estId))
                {
                    query = query.Where(m => m.c_EstadoVal == estado || m.c_EstadoVal == paddedEstado || m.Id == estId);
                }
                else
                {
                    query = query.Where(m => m.c_EstadoVal == estado || m.c_EstadoVal == paddedEstado);
                }
            }
            var rawList = await query.OrderBy(m => m.Descripcion).ToListAsync();
            var list = rawList.Select(m => new {
                id = int.TryParse(m.c_MunicipioVal, out int munId) ? munId : m.Id,
                code = m.c_MunicipioVal,
                nombre = m.Descripcion,
                estado = m.c_EstadoVal
            }).ToList();
            return Ok(list);
        }

        [HttpGet("colonias")]
        public async Task<IActionResult> GetColonias([FromQuery] string cp)
        {
            if (string.IsNullOrEmpty(cp))
            {
                return BadRequest(new { error = "Se requiere el código postal (cp)." });
            }
            var list = await _context.Colonias
                .Where(c => c.c_CodigoPostalVal == cp)
                .OrderBy(c => c.Nombre)
                .Select(c => new { id = c.Id, code = c.c_ColoniaVal, nombre = c.Nombre })
                .ToListAsync();
            return Ok(list);
        }

        [HttpGet("cp/{cp}")]
        public async Task<IActionResult> LookupCP(string cp)
        {
            string rawCp = (cp ?? "").Trim();
            if (string.IsNullOrEmpty(rawCp))
            {
                return BadRequest(new { error = "Código postal inválido." });
            }

            string paddedCp = rawCp.PadLeft(5, '0');

            var cpRecord = await _context.CPs
                .FirstOrDefaultAsync(c => c.c_CPVal == rawCp || 
                                           c.c_CPVal == paddedCp || 
                                           (c.c_CPVal != null && c.c_CPVal.Trim() == rawCp));

            string stateCode = cpRecord?.c_EstadoVal?.Trim() ?? "";
            string munCode = cpRecord?.c_MunicipioVal?.Trim() ?? "";

            // If not found in c_CP, attempt fallback from c_Colonia
            var colonias = await _context.Colonias
                .Where(c => c.c_CodigoPostalVal == rawCp || 
                            c.c_CodigoPostalVal == paddedCp || 
                            (c.c_CodigoPostalVal != null && c.c_CodigoPostalVal.Trim() == rawCp))
                .OrderBy(c => c.Nombre)
                .Select(c => new { id = c.Id, code = c.c_ColoniaVal, nombre = c.Nombre })
                .ToListAsync();

            if (cpRecord == null && rawCp.Length >= 2 && int.TryParse(rawCp.Substring(0, 2), out int cpPrefixState))
            {
                stateCode = cpPrefixState.ToString();
            }

            string paddedStateCode = stateCode.PadLeft(2, '0');
            int.TryParse(stateCode, out int rawStateId);

            var estado = await _context.Estados
                .FirstOrDefaultAsync(e => e.c_EstadoVal == stateCode || 
                                           e.c_EstadoVal == paddedStateCode || 
                                           e.Id == rawStateId || 
                                           (e.c_EstadoVal != null && e.c_EstadoVal.Trim() == stateCode));

            string paddedMunCode = munCode.PadLeft(3, '0');
            int.TryParse(munCode, out int rawMunId);

            var municipio = await _context.Municipios
                .FirstOrDefaultAsync(m => (m.c_MunicipioVal == munCode || m.c_MunicipioVal == paddedMunCode || m.Id == rawMunId || (m.c_MunicipioVal != null && m.c_MunicipioVal.Trim() == munCode)) && 
                                           (m.c_EstadoVal == stateCode || m.c_EstadoVal == paddedStateCode || (m.c_EstadoVal != null && m.c_EstadoVal.Trim() == stateCode)));

            int finalStateId = rawStateId > 0 ? rawStateId : (estado != null ? (int.TryParse(estado.c_EstadoVal, out int stVal) ? stVal : estado.Id) : 0);
            int finalMunId = rawMunId > 0 ? rawMunId : (municipio != null ? (int.TryParse(municipio.c_MunicipioVal, out int muVal) ? muVal : municipio.Id) : 0);

            string finalStateCode = estado?.c_EstadoVal ?? stateCode;
            string finalMunCode = municipio?.c_MunicipioVal ?? munCode;

            return Ok(new
            {
                estadoId = finalStateId,
                estadoCode = finalStateCode,
                estadoNombre = estado?.Descripcion ?? finalStateCode,
                municipioId = finalMunId,
                municipioCode = finalMunCode,
                municipioNombre = municipio?.Descripcion ?? finalMunCode,
                colonias = colonias
            });
        }

        [HttpGet("unidades-operativas")]
        public async Task<IActionResult> GetUnidadesOperativas()
        {
            var list = await _context.Set<CatUnOperativa>()
                .OrderBy(u => u.Nombre)
                .Select(u => new { id = u.CveUnOperativa, nombre = u.Nombre })
                .ToListAsync();
            return Ok(list);
        }
    }
}
