using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Dapper;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/catalogos-generales")]
    public class CatalogosGeneralesController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public CatalogosGeneralesController(SivilabDbContext context)
        {
            _context = context;
        }

        public class CatalogoDto
        {
            public int Id { get; set; }
            public string Descripcion { get; set; }
        }

        [HttpGet("test-db")]
        public IActionResult TestDb()
        {
            try 
            {
                using var connection = new SqlConnection(_context.Database.GetConnectionString());
                connection.Open();
                return Ok(new { status = "OK", mensaje = "Conexión a la base de datos exitosa." });
            }
            catch (Exception ex)
            {
                // Devolvemos 200 OK deliberadamente para que el navegador lo muestre en pantalla en lugar de ocultarlo como un error 500
                return Ok(new { 
                    status = "ERROR",
                    mensaje = "Falló la conexión a la base de datos.", 
                    error_principal = ex.Message, 
                    error_interno = ex.InnerException?.Message
                });
            }
        }

        [HttpGet("paises")]
        public async Task<IActionResult> GetPaises()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CvePais as Id, Descripcion FROM CatPaises ORDER BY Descripcion";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("escolaridad")]
        public async Task<IActionResult> GetEscolaridad()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveEscolaridad as Id, Descripcion FROM CatEscolaridad ORDER BY CveEscolaridad";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("situacion-migratoria")]
        public async Task<IActionResult> GetSituacionMigratoria()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveSituacionMigratoria as Id, Descripcion FROM CatSituacionMigratoria ORDER BY Descripcion";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("competencias")]
        public async Task<IActionResult> GetCompetencias()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT id_Competencia as Id, CAST(nombre as varchar(max)) as Descripcion FROM nuevoCompetencias ORDER BY CAST(nombre as varchar(max))";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("experiencia")]
        public async Task<IActionResult> GetExperiencia()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveExperiencia as Id, Descripcion FROM CatExperiencia ORDER BY CveExperiencia";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("idiomas")]
        public async Task<IActionResult> GetIdiomas()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveIdioma as Id, Descripcion FROM CatIdioma ORDER BY Descripcion";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("idioma-niveles")]
        public async Task<IActionResult> GetIdiomaNiveles()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveIdiomaNivel as Id, Descripcion FROM CatIdiomaNivel ORDER BY CveIdiomaNivel";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("discapacidades")]
        public async Task<IActionResult> GetDiscapacidades()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveDiscapacidad as Id, Descripcion FROM CatDiscapacidad ORDER BY CveDiscapacidad";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("tipo-vacante")]
        public async Task<IActionResult> GetTipoVacante()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveTipoVacante as Id, Descripcion FROM CatTipoVacante ORDER BY CveTipoVacante";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("origen-vacante")]
        public async Task<IActionResult> GetOrigenVacante()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveOrigenVac as Id, Descripcion FROM CatOrigenVac ORDER BY CveOrigenVac";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("turnos")]
        public async Task<IActionResult> GetTurnos()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveTurno as Id, Descripcion FROM CatTurno ORDER BY CveTurno";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("licencias")]
        public async Task<IActionResult> GetLicenciasManejo()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveLicenciaManejo as Id, Descripcion FROM CatLicenciaManejo ORDER BY CveLicenciaManejo";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("tipo-contrato")]
        public async Task<IActionResult> GetTipoContrato()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveTipoContrato as Id, Descripcion FROM CatTipoContrato WHERE Activo = 1 ORDER BY CveTipoContrato";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("constancia-documento")]
        public async Task<IActionResult> GetConstanciaDocumento()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveConstancia as Id, Descripcion FROM CatConstanciaDocumento WHERE Activo = 1 ORDER BY CveConstancia";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }

        [HttpGet("experiencia-puesto")]
        public async Task<IActionResult> GetExperienciaPuesto()
        {
            using var connection = new SqlConnection(_context.Database.GetConnectionString());
            var query = "SELECT CveExperienciaPuesto as Id, Descripcion FROM CatExperienciaPuesto WHERE Activo = 1 ORDER BY CveExperienciaPuesto";
            var result = await connection.QueryAsync<CatalogoDto>(query);
            return Ok(result);
        }
    }
}
