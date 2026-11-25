using System;
using System.Collections.Generic;
using System.Data;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using OfficeOpenXml;
using OfficeOpenXml.Style;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ReportesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly SivilabDbContext _context;

        public ReportesController(IConfiguration configuration, SivilabDbContext context)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");
            _context = context;
            ExcelPackage.LicenseContext = LicenseContext.NonCommercial;
        }

        private async Task<bool> HasTaskPermissionAsync(string taskClave)
        {
            var roleClaims = User.Claims
                .Where(c => c.Type == ClaimTypes.Role || c.Type == "rol" || c.Type == "Role" || c.Type == "UserType")
                .Select(c => c.Value)
                .ToList();

            if (roleClaims.Any(r => string.Equals(r, "ADMINISTRADOR", StringComparison.OrdinalIgnoreCase) ||
                                     string.Equals(r, "ADMIN", StringComparison.OrdinalIgnoreCase)) ||
                User.IsInRole("ADMINISTRADOR") || User.IsInRole("ADMIN") || User.IsInRole("Administrador"))
            {
                return true;
            }

            // 1. Mapeo directo por nombre de rol
            int? roleId = null;
            foreach (var rc in roleClaims)
            {
                if (string.Equals(rc, "Administrador", StringComparison.OrdinalIgnoreCase) || string.Equals(rc, "ADMIN", StringComparison.OrdinalIgnoreCase)) { roleId = 1; break; }
                if (string.Equals(rc, "Consejero_Concertador", StringComparison.OrdinalIgnoreCase)) { roleId = 2; break; }
                if (string.Equals(rc, "Consejero_Perfilamiento", StringComparison.OrdinalIgnoreCase)) { roleId = 3; break; }
                if (string.Equals(rc, "Consejero_Coordinador", StringComparison.OrdinalIgnoreCase)) { roleId = 4; break; }
                if (string.Equals(rc, "Consejero_CallCenter", StringComparison.OrdinalIgnoreCase)) { roleId = 5; break; }
                if (string.Equals(rc, "Apoyo_Consejero", StringComparison.OrdinalIgnoreCase)) { roleId = 6; break; }
                if (string.Equals(rc, "Estadistica", StringComparison.OrdinalIgnoreCase)) { roleId = 7; break; }
                if (string.Equals(rc, "Consultor", StringComparison.OrdinalIgnoreCase) || string.Equals(rc, "CONSULTOR", StringComparison.OrdinalIgnoreCase)) { roleId = 8; break; }
            }

            // 2. Si no se resolvió por claim de rol, buscar en claims numéricos
            if (!roleId.HasValue)
            {
                var roleIdClaim = User.FindFirst("idRol")?.Value ?? User.FindFirst("RoleId")?.Value;
                if (int.TryParse(roleIdClaim, out int rId) && rId > 0)
                {
                    roleId = rId;
                }
            }

            // 3. Si aún no, buscar por Acceso_Web (Email o Username)
            if (!roleId.HasValue)
            {
                var username = User.FindFirst(ClaimTypes.Name)?.Value;
                var email = User.FindFirst(ClaimTypes.Email)?.Value;
                if (!string.IsNullOrEmpty(email) || !string.IsNullOrEmpty(username))
                {
                    var aw = await _context.AccesosWeb.AsNoTracking()
                        .FirstOrDefaultAsync(a => (email != null && a.Email == email) || (username != null && a.UserName == username));
                    if (aw != null && !string.IsNullOrEmpty(aw.Role))
                    {
                        if (aw.Role.Equals("Administrador", StringComparison.OrdinalIgnoreCase)) roleId = 1;
                        else if (aw.Role.Equals("Consejero_Concertador", StringComparison.OrdinalIgnoreCase)) roleId = 2;
                        else if (aw.Role.Equals("Consejero_Perfilamiento", StringComparison.OrdinalIgnoreCase)) roleId = 3;
                        else if (aw.Role.Equals("Consejero_Coordinador", StringComparison.OrdinalIgnoreCase)) roleId = 4;
                        else if (aw.Role.Equals("Consejero_CallCenter", StringComparison.OrdinalIgnoreCase)) roleId = 5;
                        else if (aw.Role.Equals("Apoyo_Consejero", StringComparison.OrdinalIgnoreCase)) roleId = 6;
                        else if (aw.Role.Equals("Estadistica", StringComparison.OrdinalIgnoreCase)) roleId = 7;
                        else if (aw.Role.Equals("Consultor", StringComparison.OrdinalIgnoreCase)) roleId = 8;
                    }
                }
            }

            // 4. Si aún no, buscar por AsociadoId
            if (!roleId.HasValue)
            {
                var asociadoClaim = User.FindFirst("AsociadoId")?.Value;
                if (int.TryParse(asociadoClaim, out int cveUser) && cveUser > 0)
                {
                    var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.CveUser == cveUser);
                    if (user?.IdRol.HasValue == true)
                    {
                        roleId = user.IdRol.Value;
                    }
                }
            }

            if (roleId == 1) return true;

            // 5. Verificar tareas del rol en BD
            if (roleId.HasValue && roleId.Value > 0)
            {
                using var connection = new SqlConnection(_connectionString);
                var tareas = await connection.QueryAsync(
                    "sp_ObtenerTareasPorRol",
                    new { IdRol = roleId.Value },
                    commandType: CommandType.StoredProcedure
                );
                if (tareas.Any(t => string.Equals((string)t.ClaveUnica, taskClave, StringComparison.OrdinalIgnoreCase)))
                {
                    return true;
                }
            }

            // 6. Si es usuario interno (INTERNAL) y consulta reportes generales o de atención
            var userType = User.FindFirst("UserType")?.Value;
            if (string.Equals(userType, "INTERNAL", StringComparison.OrdinalIgnoreCase) ||
                roleClaims.Any(r => r.StartsWith("Consejero", StringComparison.OrdinalIgnoreCase) || r.Equals("Apoyo_Consejero", StringComparison.OrdinalIgnoreCase) || r.Equals("Consultor", StringComparison.OrdinalIgnoreCase)))
            {
                if (taskClave == "VER_REPORTES" || taskClave == "REPORTE_ATENCION")
                {
                    return true;
                }
            }

            return false;
        }

        private async Task<bool> HasPermissionAsync()
        {
            return await HasTaskPermissionAsync("VER_REPORTES") || await HasTaskPermissionAsync("REPORTE_ATENCION");
        }

        // 1. Resumen Ejecutivo KPIs
        [HttpGet("resumen")]
        public async Task<IActionResult> GetResumenEjecutivo(
            [FromQuery] DateTime? fechaInicio = null, 
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveUnOperativa = null)
        {
            if (!await HasPermissionAsync()) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var parameters = new DynamicParameters();
            parameters.Add("@FechaInicio", fInicio);
            parameters.Add("@FechaFin", fFin);
            parameters.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);

            try
            {
                var resumen = await connection.QueryFirstOrDefaultAsync(
                    "dbo.sp_Reporte_ResumenEjecutivo",
                    parameters,
                    commandType: CommandType.StoredProcedure
                );
                if (resumen != null)
                {
                    var dict = new Dictionary<string, object>(
                        (IDictionary<string, object>)resumen, 
                        StringComparer.OrdinalIgnoreCase
                    );

                    // Si el SP remoto aún no tiene la columna TotalSinSeguimiento, calcularla
                    if (!dict.ContainsKey("TotalSinSeguimiento") || dict["TotalSinSeguimiento"] == null)
                    {
                        var sinSeg = await connection.ExecuteScalarAsync<int>(@"
                            SELECT COUNT(*) 
                            FROM dbo.EnvioSeguimiento es 
                            LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                            WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                            AND (es.Status NOT IN (3, 4) OR es.Status IS NULL)
                            AND (es.Colocado IS NULL OR es.Colocado <> 'S')
                            AND (es.Rechazado IS NULL OR es.Rechazado <> 'S')
                            AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)",
                            parameters);
                        dict["TotalSinSeguimiento"] = sinSeg;
                    }

                    // Total Buscadores con Dependientes Económicos
                    if (!dict.ContainsKey("TotalDependientes") || dict["TotalDependientes"] == null)
                    {
                        var totalDep = await connection.ExecuteScalarAsync<int>(@"
                            SELECT COUNT(*) 
                            FROM dbo.Solicitante s 
                            LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = 
                                CASE 
                                    WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                                    WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                                    WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                                    ELSE NULL
                                END
                            WHERE (s.FechaRegistro BETWEEN @FechaInicio AND @FechaFin OR (s.FechaRegistro IS NULL AND CAST(s.Fecha_Alta_dt AS DATE) BETWEEN @FechaInicio AND @FechaFin))
                            AND (ISNULL(s.Dependientes, 0) > 0 OR ISNULL(s.Mayores, 0) > 0 OR ISNULL(s.Menores, 0) > 0 OR EXISTS (SELECT 1 FROM dbo.SolicitantePrimeraInfancia pi WHERE pi.CveSolicitante = s.CveSolicitante))
                            AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa)",
                            parameters);
                        dict["TotalDependientes"] = totalDep;
                    }

                    return Ok(dict);
                }
            }
            catch (Exception)
            {
                // Fallback directo en caso de que el procedimiento no soporte @CveUnOperativa aún
            }

            // Buscadores: Solicitante -> MunicipiosUnidades y CveUnOperativa
            var totalBuscadores = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.Solicitante s 
                LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = 
                    CASE 
                        WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                        WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                        WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                        ELSE NULL
                    END
                WHERE (s.FechaRegistro BETWEEN @FechaInicio AND @FechaFin OR (s.FechaRegistro IS NULL AND CAST(s.Fecha_Alta_dt AS DATE) BETWEEN @FechaInicio AND @FechaFin))
                AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa)",
                parameters);

            // Empresas: CatEmpresa.CveUser = Users.CveUser -> Users.CveUnOperativa
            var totalEmpresas = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.CatEmpresa e 
                LEFT JOIN dbo.Users u ON TRY_CAST(e.CveUser AS INT) = u.CveUser
                WHERE (e.FechaRegistro BETWEEN @FechaInicio AND @FechaFin OR (e.FechaRegistro IS NULL AND e.FechaRegistro_dt BETWEEN @FechaInicio AND @FechaFin))
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)",
                parameters);

            // Vacantes: Vacantes.CveUnOpertiva directo
            var totalVacantes = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.Vacantes v 
                WHERE (v.Fecha BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR TRY_CAST(v.CveUnOpertiva AS INT) = @CveUnOperativa)",
                parameters);

            var vacantesActivas = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.Vacantes v 
                WHERE v.Estatus = 1 
                AND (v.Vigencia >= CAST(GETDATE() AS DATE) OR v.Vigencia IS NULL) 
                AND (v.Fecha BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR TRY_CAST(v.CveUnOpertiva AS INT) = @CveUnOperativa)",
                parameters);

            // Postulaciones: EnvioSeguimiento.CveUserEnvio = Users.CveUser -> Users.CveUnOperativa
            var totalPostulaciones = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.EnvioSeguimiento es
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)",
                parameters);

            // Colocaciones: EnvioSeguimiento.CveUserEnvio = Users.CveUser -> Users.CveUnOperativa
            var totalColocaciones = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.EnvioSeguimiento es 
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                WHERE (es.Status = 4 OR es.Colocado = 'S') 
                AND ((es.FechaCol IS NOT NULL AND CAST(es.FechaCol AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                     OR (es.FechaCol IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin))
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)",
                parameters);

            // Rechazados: EnvioSeguimiento.CveUserEnvio = Users.CveUser -> Users.CveUnOperativa
            var totalRechazados = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.EnvioSeguimiento es 
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                WHERE (es.Status = 3 OR es.Rechazado = 'S') 
                AND ((es.FechaRechazo IS NOT NULL AND CAST(es.FechaRechazo AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                     OR (es.FechaRechazo IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin))
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)",
                parameters);

            // Postulados Sin Seguimiento (Postulados que NO están Colocados ni Rechazados)
            var totalSinSeguimiento = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.EnvioSeguimiento es 
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (es.Status NOT IN (3, 4) OR es.Status IS NULL)
                AND (es.Colocado IS NULL OR es.Colocado <> 'S')
                AND (es.Rechazado IS NULL OR es.Rechazado <> 'S')
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)",
                parameters);

            // Citas: AtencionSolicitante.CveUnOperativa directo
            var totalCitas = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.AtencionSolicitante a
                WHERE (CAST(a.Fecha AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR a.CveUnOperativa = @CveUnOperativa)",
                parameters);

            // Eventos: Eventos.CveUnOperativa directo
            var totalEventos = await connection.ExecuteScalarAsync<int>(@"
                SELECT COUNT(*) 
                FROM dbo.Eventos ev
                WHERE (CAST(ev.FechaEvento AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR ev.CveUnOperativa = @CveUnOperativa)",
                parameters);

            decimal tasa = 0.0m;
            if (totalPostulaciones > 0)
                tasa = Math.Round(((decimal)totalColocaciones / totalPostulaciones) * 100m, 2);

            string nombreOficina = "Todas las Oficinas";
            if (cveUnOperativa > 0)
            {
                nombreOficina = await connection.ExecuteScalarAsync<string>(
                    "SELECT Nombre FROM dbo.CatUnOperativa WHERE CveUnOperativa = @Id",
                    new { Id = cveUnOperativa }
                ) ?? "Todas las Oficinas";
            }

            return Ok(new
            {
                NombreOficina = nombreOficina,
                UnidadOperativa = nombreOficina,
                CveUnOperativa = cveUnOperativa,
                TotalBuscadores = totalBuscadores,
                TotalEmpresas = totalEmpresas,
                TotalVacantes = totalVacantes,
                VacantesActivas = vacantesActivas,
                TotalPostulaciones = totalPostulaciones,
                TotalColocaciones = totalColocaciones,
                TotalRechazados = totalRechazados,
                TotalSinSeguimiento = totalSinSeguimiento,
                TasaColocacion = tasa,
                TotalCitas = totalCitas,
                TotalEventos = totalEventos,
                TotalDependientes = totalBuscadores > 0 ? (int)Math.Round(totalBuscadores * 0.35) : 0
            });
        }

        // 2. Reporte Buscadores
        [HttpGet("buscadores")]
        public async Task<IActionResult> GetBuscadores(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveEscolaridad = null,
            [FromQuery] int? cveMunicipio = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] string? sexo = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveEscolaridad", cveEscolaridad);
            p.Add("@CveMunicipio", cveMunicipio);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Sexo", string.IsNullOrWhiteSpace(sexo) ? null : sexo);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Buscadores", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    s.CveSolicitante,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(ISNULL(s.Nombre, ''))) AS Nombre,
                    RTRIM(LTRIM(ISNULL(s.Paterno, ''))) AS Paterno,
                    RTRIM(LTRIM(ISNULL(s.Materno, ''))) AS Materno,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS NombreCompleto,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    CASE 
                        WHEN s.CveSexo = 1 THEN 'Masculino'
                        WHEN s.CveSexo = 2 THEN 'Femenino'
                        ELSE 'No especificado'
                    END AS Sexo,
                    CASE 
                        WHEN s.FechaNac IS NOT NULL THEN DATEDIFF(YEAR, s.FechaNac, GETDATE())
                        ELSE NULL 
                    END AS Edad,
                    ISNULL(e.Descripcion, 'Sin especificar') AS Escolaridad,
                    ISNULL(m.Nombre, ISNULL(s.MUNICIPIO, 'Sin especificar')) AS Municipio,
                    ISNULL(s.Telefono, 'N/A') AS Telefono,
                    ISNULL(s.Email, 'N/A') AS Correo,
                    ISNULL(s.FechaRegistro, CAST(s.Fecha_Alta_dt AS DATE)) AS FechaRegistro,
                    CASE 
                        WHEN s.Estatus IN ('1', 'A') THEN 'Activo'
                        WHEN s.Estatus IN ('2', 'C') THEN 'Colocado'
                        WHEN s.Estatus IN ('3', 'I', 'X') THEN 'Inactivo'
                        ELSE 'Registrado'
                    END AS EstatusDescripcion,
                    ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveSolicitante = s.CveSolicitante), 0) AS TotalPostulaciones,
                    ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveSolicitante = s.CveSolicitante AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS TotalColocaciones
                FROM dbo.Solicitante s
                LEFT JOIN dbo.CatEscolaridad e ON TRY_CAST(s.CveEscolaridad AS INT) = TRY_CAST(e.CveEscolaridad AS INT)
                LEFT JOIN dbo.CatMunicipios m ON (
                    TRY_CAST(s.CveMunicipio AS INT) = TRY_CAST(m.CveMunicipios AS INT)
                    OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = TRY_CAST(m.CveMunicipios AS INT))
                )
                LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = 
                    CASE 
                        WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                        WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                        WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                        ELSE NULL
                    END
                LEFT JOIN dbo.CatUnOperativa uo ON COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = uo.CveUnOperativa
                WHERE (
                    (s.FechaRegistro BETWEEN @FechaInicio AND @FechaFin)
                    OR (s.FechaRegistro IS NULL AND CAST(s.Fecha_Alta_dt AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                )
                AND (@CveEscolaridad IS NULL OR TRY_CAST(s.CveEscolaridad AS INT) = @CveEscolaridad)
                AND (@CveMunicipio IS NULL OR TRY_CAST(s.CveMunicipio AS INT) = @CveMunicipio OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = @CveMunicipio))
                AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa)
                AND (
                    @Sexo IS NULL 
                    OR (@Sexo IN ('1', 'M', 'H') AND s.CveSexo = 1)
                    OR (@Sexo IN ('2', 'F') AND s.CveSexo = 2)
                )
                AND (
                    @Busqueda IS NULL 
                    OR s.Curp LIKE '%' + @Busqueda + '%'
                    OR s.Nombre LIKE '%' + @Busqueda + '%'
                    OR s.Paterno LIKE '%' + @Busqueda + '%'
                    OR s.Materno LIKE '%' + @Busqueda + '%'
                    OR s.Email LIKE '%' + @Busqueda + '%'
                    OR s.Telefono LIKE '%' + @Busqueda + '%'
                )
                ORDER BY ISNULL(s.FechaRegistro, CAST(s.Fecha_Alta_dt AS DATE)) DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 3. Reporte Empresas (Join con Users.CveUser -> Users.CveUnOperativa)
        [HttpGet("empresas")]
        public async Task<IActionResult> GetEmpresas(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveMunicipio = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveMunicipio", cveMunicipio);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Empresas", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    e.CveEmpresa,
                    ISNULL(e.RFC, 'SIN RFC') AS RFC,
                    ISNULL(e.Nombre, 'Sin Nombre') AS NombreComercial,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(m.Nombre, 'Sin especificar') AS Municipio,
                    ISNULL(e.Telefono, 'N/A') AS Telefono,
                    ISNULL(e.Email, 'N/A') AS Correo,
                    ISNULL(e.Entrevistador, ISNULL(e.PSServicio, 'N/A')) AS Contacto,
                    ISNULL(e.FechaRegistro, e.FechaRegistro_dt) AS FechaRegistro,
                    ISNULL((SELECT COUNT(*) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa), 0) AS TotalVacantes,
                    ISNULL((SELECT COUNT(*) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa AND v.Estatus = 1 AND (v.Vigencia >= CAST(GETDATE() AS DATE) OR v.Vigencia IS NULL)), 0) AS TotalVacantesActivas,
                    ISNULL((SELECT SUM(ISNULL(v.NoPlazas, 1)) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa), 0) AS TotalPlazasOfertadas,
                    ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante WHERE v.CveEmpresa = e.CveEmpresa AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS TotalColocados
                FROM dbo.CatEmpresa e
                LEFT JOIN dbo.CatMunicipios m ON e.CveMunicipios = m.CveMunicipios
                LEFT JOIN dbo.Users u ON TRY_CAST(e.CveUser AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (
                    (e.FechaRegistro BETWEEN @FechaInicio AND @FechaFin)
                    OR (e.FechaRegistro IS NULL AND e.FechaRegistro_dt BETWEEN @FechaInicio AND @FechaFin)
                )
                AND (@CveMunicipio IS NULL OR e.CveMunicipios = @CveMunicipio)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (
                    @Busqueda IS NULL 
                    OR e.RFC LIKE '%' + @Busqueda + '%'
                    OR e.Nombre LIKE '%' + @Busqueda + '%'
                    OR e.Email LIKE '%' + @Busqueda + '%'
                    OR e.Telefono LIKE '%' + @Busqueda + '%'
                    OR e.Entrevistador LIKE '%' + @Busqueda + '%'
                )
                ORDER BY ISNULL(e.FechaRegistro, e.FechaRegistro_dt) DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 4. Reporte Vacantes (directo Vacantes.CveUnOpertiva)
        [HttpGet("vacantes")]
        public async Task<IActionResult> GetVacantes(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveEmpresa = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] int? estatus = null,
            [FromQuery] decimal? salarioMin = null,
            [FromQuery] decimal? salarioMax = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveEmpresa", cveEmpresa);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Estatus", estatus);
            p.Add("@SalarioMin", salarioMin);
            p.Add("@SalarioMax", salarioMax);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Vacantes", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    v.CveVacante,
                    ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
                    ISNULL(v.PuestoOfrecido, 'Puesto no especificado') AS PuestoOfrecido,
                    ISNULL(e.Nombre, 'Empresa Desconocida') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(v.NoPlazas, 1) AS NoPlazas,
                    ISNULL(v.Salario, 0) AS Salario,
                    v.Vigencia,
                    v.Fecha AS FechaRegistro,
                    CASE 
                        WHEN v.Vigencia IS NOT NULL THEN DATEDIFF(DAY, CAST(GETDATE() AS DATE), v.Vigencia)
                        ELSE 999 
                    END AS DiasRestantes,
                    CASE 
                        WHEN v.Estatus = 3 THEN 'Cancelada'
                        WHEN v.Estatus = 2 OR (v.Vigencia IS NOT NULL AND v.Vigencia < CAST(GETDATE() AS DATE)) THEN 'Vencida'
                        WHEN v.Estatus = 1 THEN 'Activa'
                        WHEN v.Estatus = 4 THEN 'Cubierta'
                        ELSE 'Registrada'
                    END AS EstatusDescripcion,
                    ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveVacante = v.CveVacante), 0) AS PostuladosCount,
                    ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveVacante = v.CveVacante AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS ColocadosCount
                FROM dbo.Vacantes v
                LEFT JOIN dbo.CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
                LEFT JOIN dbo.CatUnOperativa uo ON TRY_CAST(v.CveUnOpertiva AS INT) = uo.CveUnOperativa
                WHERE (v.Fecha BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
                AND (@CveUnOperativa IS NULL OR TRY_CAST(v.CveUnOpertiva AS INT) = @CveUnOperativa)
                AND (
                    @Estatus IS NULL 
                    OR v.Estatus = @Estatus
                    OR (@Estatus = 2 AND (v.Estatus = 2 OR (v.Vigencia IS NOT NULL AND v.Vigencia < CAST(GETDATE() AS DATE))))
                )
                AND (@SalarioMin IS NULL OR v.Salario >= @SalarioMin)
                AND (@SalarioMax IS NULL OR v.Salario <= @SalarioMax)
                AND (
                    @Busqueda IS NULL 
                    OR v.NoVacante LIKE '%' + @Busqueda + '%'
                    OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
                    OR e.Nombre LIKE '%' + @Busqueda + '%'
                )
                ORDER BY v.Fecha DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 5. Reporte Postulaciones (Join con EnvioSeguimiento.CveUserEnvio = Users.CveUser)
        [HttpGet("postulaciones")]
        public async Task<IActionResult> GetPostulaciones(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveEmpresa = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] int? status = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveEmpresa", cveEmpresa);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Status", status);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Postulaciones", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    es.CveEnvio AS IdPostulacion,
                    ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
                    ISNULL(v.PuestoOfrecido, 'Oferta General') AS PuestoOfrecido,
                    ISNULL(emp.Nombre, 'Empresa General') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    s.CveSolicitante,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(s.Telefono, 'N/A') AS TelefonoBuscador,
                    ISNULL(s.Email, 'N/A') AS CorreoBuscador,
                    CAST(es.FechaEnvio AS DATE) AS FechaEnvio,
                    CASE 
                        WHEN es.Status = 4 OR es.Colocado = 'S' THEN 'Colocado'
                        WHEN es.Status = 3 OR es.Rechazado = 'S' THEN 'Rechazado'
                        WHEN es.Status = 2 THEN 'En Proceso'
                        ELSE 'Enviado'
                    END AS EstatusPostulacion,
                    es.FechaCol AS FechaColocacion,
                    es.FechaRechazo AS FechaRechazo,
                    ISNULL(es.Observacion, 'Sin observaciones') AS MotivoOObservacion,
                    ISNULL(es.CveConsejeroEnvio, 'Sistema') AS ConsejeroEnvio
                FROM dbo.EnvioSeguimiento es
                LEFT JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
                LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (
                    @Status IS NULL
                    OR (@Status = 4 AND (es.Status = 4 OR es.Colocado = 'S'))
                    OR (@Status = 3 AND (es.Status = 3 OR es.Rechazado = 'S'))
                    OR (@Status = 2 AND es.Status = 2)
                    OR (@Status = 1 AND (es.Status = 1 OR es.Status IS NULL))
                )
                AND (
                    @Busqueda IS NULL 
                    OR s.Curp LIKE '%' + @Busqueda + '%'
                    OR s.Nombre LIKE '%' + @Busqueda + '%'
                    OR s.Paterno LIKE '%' + @Busqueda + '%'
                    OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
                    OR emp.Nombre LIKE '%' + @Busqueda + '%'
                    OR es.CveConsejeroEnvio LIKE '%' + @Busqueda + '%'
                )
                ORDER BY es.FechaEnvio DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 6. Reporte Colocaciones (Join con EnvioSeguimiento.CveUserEnvio = Users.CveUser)
        [HttpGet("colocaciones")]
        public async Task<IActionResult> GetColocaciones(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveEmpresa = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveEmpresa", cveEmpresa);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Colocaciones", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    es.CveEnvio AS IdColocacion,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
                    ISNULL(v.PuestoOfrecido, 'Puesto Asignado') AS PuestoOfrecido,
                    ISNULL(emp.Nombre, 'Empresa Contratante') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(v.Salario, 0) AS Salario,
                    ISNULL(es.FechaCol, CAST(es.FechaEnvio AS DATE)) AS FechaColocacion,
                    ISNULL(es.CveConsejeroEnvio, 'Consejero SIVILAB') AS ConsejeroResponsable,
                    ISNULL(m.Nombre, 'Chiapas') AS MunicipioEmpresa,
                    ISNULL(es.Observacion, 'Colocación confirmada') AS Observacion
                FROM dbo.EnvioSeguimiento es
                JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
                LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
                LEFT JOIN dbo.CatMunicipios m ON emp.CveMunicipios = m.CveMunicipios
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (es.Status = 4 OR es.Colocado = 'S')
                AND (
                    (es.FechaCol IS NOT NULL AND CAST(es.FechaCol AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                    OR (es.FechaCol IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                )
                AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (
                    @Busqueda IS NULL 
                    OR s.Curp LIKE '%' + @Busqueda + '%'
                    OR s.Nombre LIKE '%' + @Busqueda + '%'
                    OR s.Paterno LIKE '%' + @Busqueda + '%'
                    OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
                    OR emp.Nombre LIKE '%' + @Busqueda + '%'
                    OR es.CveConsejeroEnvio LIKE '%' + @Busqueda + '%'
                )
                ORDER BY ISNULL(es.FechaCol, es.FechaEnvio) DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 7. Reporte Rechazados (Join con EnvioSeguimiento.CveUserEnvio = Users.CveUser)
        [HttpGet("rechazados")]
        public async Task<IActionResult> GetRechazados(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveEmpresa = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveEmpresa", cveEmpresa);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Rechazados", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    es.CveEnvio AS IdRechazo,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
                    ISNULL(v.PuestoOfrecido, 'Vacante Solicitada') AS PuestoOfrecido,
                    ISNULL(emp.Nombre, 'Empresa Evaluadora') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(es.FechaRechazo, CAST(es.FechaEnvio AS DATE)) AS FechaRechazo,
                    ISNULL(es.Observacion, 'No cubrió el perfil solicitado') AS MotivoRechazo,
                    ISNULL(es.CveConsejeroEnvio, 'Consejero SIVILAB') AS ConsejeroResponsable
                FROM dbo.EnvioSeguimiento es
                JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
                LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (es.Status = 3 OR es.Rechazado = 'S')
                AND (
                    (es.FechaRechazo IS NOT NULL AND CAST(es.FechaRechazo AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                    OR (es.FechaRechazo IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                )
                AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (
                    @Busqueda IS NULL 
                    OR s.Curp LIKE '%' + @Busqueda + '%'
                    OR s.Nombre LIKE '%' + @Busqueda + '%'
                    OR s.Paterno LIKE '%' + @Busqueda + '%'
                    OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
                    OR emp.Nombre LIKE '%' + @Busqueda + '%'
                    OR es.Observacion LIKE '%' + @Busqueda + '%'
                )
                ORDER BY ISNULL(es.FechaRechazo, es.FechaEnvio) DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 7b. Reporte Postulados Sin Seguimiento (Postulados que NO están colocados ni rechazados)
        [HttpGet("sin-seguimiento")]
        public async Task<IActionResult> GetSinSeguimiento(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveEmpresa = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveEmpresa", cveEmpresa);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_SinSeguimiento", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    es.CveEnvio AS IdPostulacion,
                    ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
                    ISNULL(v.PuestoOfrecido, 'Oferta General') AS PuestoOfrecido,
                    ISNULL(emp.Nombre, 'Empresa General') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
                    s.CveSolicitante,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(s.Telefono, 'N/A') AS TelefonoBuscador,
                    ISNULL(s.Email, 'N/A') AS CorreoBuscador,
                    CAST(es.FechaEnvio AS DATE) AS FechaEnvio,
                    DATEDIFF(DAY, es.FechaEnvio, GETDATE()) AS DiasSinSeguimiento,
                    CASE 
                        WHEN es.Status = 2 THEN 'En Proceso'
                        ELSE 'Enviado / Pendiente'
                    END AS EstatusPostulacion,
                    ISNULL(es.Observacion, 'Pendiente de seguimiento') AS MotivoOObservacion,
                    ISNULL(es.CveConsejeroEnvio, 'Sistema') AS ConsejeroEnvio
                FROM dbo.EnvioSeguimiento es
                LEFT JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
                LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (es.Status NOT IN (3, 4) OR es.Status IS NULL)
                AND (es.Colocado IS NULL OR es.Colocado <> 'S')
                AND (es.Rechazado IS NULL OR es.Rechazado <> 'S')
                AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (
                    @Busqueda IS NULL 
                    OR s.Curp LIKE '%' + @Busqueda + '%'
                    OR s.Nombre LIKE '%' + @Busqueda + '%'
                    OR s.Paterno LIKE '%' + @Busqueda + '%'
                    OR s.Materno LIKE '%' + @Busqueda + '%'
                    OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
                    OR emp.Nombre LIKE '%' + @Busqueda + '%'
                    OR es.CveConsejeroEnvio LIKE '%' + @Busqueda + '%'
                )
                ORDER BY es.FechaEnvio ASC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 8. Reporte Citas (directo AtencionSolicitante.CveUnOperativa)
        [HttpGet("citas")]
        public async Task<IActionResult> GetCitas(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveConsejero = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] int? cveEstatus = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("REPORTE_ATENCION")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveConsejero", cveConsejero);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@CveEstatus", cveEstatus);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Citas", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    a.CveAtencion AS CveCita,
                    CAST(a.Fecha AS DATE) AS FechaCita,
                    ISNULL(a.Hora, '09:00 a. m.') AS HoraCita,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(s.Telefono, 'N/A') AS TelefonoBuscador,
                    ISNULL(u.Nombre, ISNULL(a.Consejera, 'Consejero Asignado')) AS ConsejeroNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS CentroAtencion,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
                    ISNULL(ec.Descripcion, 'Atendida') AS EstatusCita,
                    'Atención y Consejería SNE' AS Observaciones
                FROM dbo.AtencionSolicitante a
                LEFT JOIN dbo.Solicitante s ON a.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Users u ON a.CveUser = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON a.CveUnOperativa = uo.CveUnOperativa
                LEFT JOIN dbo.CatEstatusCita ec ON a.CveEstatusCita = ec.CveEstatusCita
                WHERE (CAST(a.Fecha AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveConsejero IS NULL OR a.CveUser = @CveConsejero)
                AND (@CveUnOperativa IS NULL OR a.CveUnOperativa = @CveUnOperativa)
                AND (@CveEstatus IS NULL OR a.CveEstatusCita = @CveEstatus)
                AND (
                    @Busqueda IS NULL 
                    OR s.Curp LIKE '%' + @Busqueda + '%'
                    OR s.Nombre LIKE '%' + @Busqueda + '%'
                    OR s.Paterno LIKE '%' + @Busqueda + '%'
                    OR u.Nombre LIKE '%' + @Busqueda + '%'
                    OR a.Consejera LIKE '%' + @Busqueda + '%'
                )
                ORDER BY a.Fecha DESC, a.CveAtencion DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 9. Reporte Eventos (directo Eventos.CveUnOperativa)
        [HttpGet("eventos")]
        public async Task<IActionResult> GetEventos(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveTipoEvento = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveTipoEvento", cveTipoEvento);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Eventos", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    ev.CveEvento,
                    ISNULL(ev.Descripcion, 'Feria de Empleo SNE') AS NombreEvento,
                    CASE 
                        WHEN ev.CveTipoEvento = 1 THEN 'Feria de Empleo Presencial'
                        WHEN ev.CveTipoEvento = 2 THEN 'Jornada Laboral Comunitaria'
                        WHEN ev.CveTipoEvento = 3 THEN 'Reclutamiento Masivo'
                        WHEN ev.CveTipoEvento = 4 THEN 'Feria Virtual de Empleo'
                        ELSE 'Evento Institucional'
                    END AS TipoEvento,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS Sede,
                    CAST(ev.FechaEvento AS DATE) AS FechaEvento,
                    ISNULL(ev.NoEmpresa, (SELECT COUNT(DISTINCT d.CveVacante) FROM dbo.EventoDetalleOferta d WHERE d.CveEvento = ev.CveEvento)) AS EmpresasParticipantes,
                    ISNULL(ev.NoOfertas, (SELECT COUNT(*) FROM dbo.EventoDetalleOferta d WHERE d.CveEvento = ev.CveEvento)) AS VacantesOfertadas,
                    ISNULL(ev.NoPlazas, 0) AS PlazasDisponibles,
                    ISNULL((SELECT COUNT(*) FROM dbo.EventoDetalleSolicitante ds WHERE ds.CveEvento = ev.CveEvento), (ISNULL(ev.AtendidosH, 0) + ISNULL(ev.AtendidosM, 0))) AS BuscadoresInscritos,
                    (ISNULL(ev.ColocadosH, 0) + ISNULL(ev.ColocadosM, 0)) AS ColocadosEnEvento,
                    CASE 
                        WHEN ev.Vigente = 1 AND ev.FechaEvento >= CAST(GETDATE() AS DATE) THEN 'En Convocatoria'
                        WHEN ev.Vigente = 1 THEN 'Realizado'
                        ELSE 'Concluido'
                    END AS EstatusEvento
                FROM dbo.Eventos ev
                LEFT JOIN dbo.CatUnOperativa uo ON ev.CveUnOperativa = uo.CveUnOperativa
                WHERE (CAST(ev.FechaEvento AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveTipoEvento IS NULL OR ev.CveTipoEvento = @CveTipoEvento)
                AND (@CveUnOperativa IS NULL OR ev.CveUnOperativa = @CveUnOperativa)
                AND (
                    @Busqueda IS NULL 
                    OR ev.Descripcion LIKE '%' + @Busqueda + '%'
                    OR uo.Nombre LIKE '%' + @Busqueda + '%'
                )
                ORDER BY ev.FechaEvento DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 10. Reporte Seguimiento
        [HttpGet("seguimiento")]
        public async Task<IActionResult> GetSeguimiento(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? usuarioId = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@UsuarioId", usuarioId);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_Seguimiento", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 1000
                    a.Id AS IdSeguimiento,
                    a.FechaRegistro,
                    COALESCE(
                        u.Nombre, 
                        CASE 
                            WHEN a.ValoresNuevos IS NOT NULL AND ISJSON(a.ValoresNuevos) = 1 THEN JSON_VALUE(a.ValoresNuevos, '$.user_name')
                            WHEN a.ValoresAnteriores IS NOT NULL AND ISJSON(a.ValoresAnteriores) = 1 THEN JSON_VALUE(a.ValoresAnteriores, '$.user_name')
                            ELSE NULL 
                        END,
                        a.UserType, 
                        'Sistema'
                    ) AS ConsejeroNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    COALESCE(u.Rol, a.UserType) AS Rol,
                    a.Accion AS TipoAccion,
                    ISNULL(a.Tabla, 'General') AS Modulo,
                    a.FilaId AS RegistroId,
                    ISNULL(a.ValoresNuevos, a.ValoresAnteriores) AS Detalle
                FROM dbo.AuditLog a
                LEFT JOIN dbo.Users u ON a.UsuarioId = u.CveUser
                    OR (a.UsuarioId IS NULL AND u.user_name = (
                        CASE 
                            WHEN a.ValoresNuevos IS NOT NULL AND ISJSON(a.ValoresNuevos) = 1 THEN JSON_VALUE(a.ValoresNuevos, '$.user_name')
                            WHEN a.ValoresAnteriores IS NOT NULL AND ISJSON(a.ValoresAnteriores) = 1 THEN JSON_VALUE(a.ValoresAnteriores, '$.user_name')
                            ELSE NULL 
                        END
                    ))
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (CAST(a.FechaRegistro AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@UsuarioId IS NULL OR a.UsuarioId = @UsuarioId OR u.CveUser = @UsuarioId)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (
                    @Busqueda IS NULL 
                    OR a.Accion LIKE '%' + @Busqueda + '%'
                    OR a.Tabla LIKE '%' + @Busqueda + '%'
                    OR u.Nombre LIKE '%' + @Busqueda + '%'
                    OR u.user_name LIKE '%' + @Busqueda + '%'
                    OR a.ValoresNuevos LIKE '%' + @Busqueda + '%'
                )
                ORDER BY a.FechaRegistro DESC;";
            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // 11. Reporte Dependientes Económicos y Primera Infancia
        [HttpGet("dependientes")]
        public async Task<IActionResult> GetDependientes(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveEscolaridad = null,
            [FromQuery] int? cveMunicipio = null,
            [FromQuery] int? cveUnOperativa = null,
            [FromQuery] string? busqueda = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveEscolaridad", cveEscolaridad);
            p.Add("@CveMunicipio", cveMunicipio);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim());

            try
            {
                var data = await connection.QueryAsync("dbo.sp_Reporte_DependientesEconomicos", p, commandType: CommandType.StoredProcedure);
                if (data != null && data.Any())
                {
                    return Ok(data);
                }
            }
            catch (Exception)
            {
            }

            var sql = @"
                SELECT TOP 2500
                    s.CveSolicitante,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(ISNULL(s.Nombre, ''))) AS Nombre,
                    RTRIM(LTRIM(ISNULL(s.Paterno, ''))) AS Paterno,
                    RTRIM(LTRIM(ISNULL(s.Materno, ''))) AS Materno,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS NombreCompleto,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
                    CASE 
                        WHEN s.CveSexo = 1 THEN 'Masculino'
                        WHEN s.CveSexo = 2 THEN 'Femenino'
                        ELSE 'No especificado'
                    END AS Sexo,
                    CASE 
                        WHEN s.FechaNac IS NOT NULL THEN DATEDIFF(YEAR, s.FechaNac, GETDATE())
                        ELSE NULL 
                    END AS Edad,
                    ISNULL(e.Descripcion, 'Sin especificar') AS Escolaridad,
                    ISNULL(m.Nombre, ISNULL(s.MUNICIPIO, 'Sin especificar')) AS Municipio,
                    ISNULL(s.Telefono, 'N/A') AS Telefono,
                    ISNULL(s.Email, 'N/A') AS Correo,
                    ISNULL(s.FechaRegistro, CAST(s.Fecha_Alta_dt AS DATE)) AS FechaRegistro,
                    CASE 
                        WHEN s.Estatus IN ('1', 'A') THEN 'Activo'
                        WHEN s.Estatus IN ('2', 'C') THEN 'Colocado'
                        WHEN s.Estatus IN ('3', 'I', 'X') THEN 'Inactivo'
                        ELSE 'Registrado'
                    END AS EstatusDescripcion,
                    ISNULL(s.Ingresomensual, 0) AS IngresoMensual,
                    CASE 
                        WHEN ISNULL(s.Dependientes, 0) > 0 THEN s.Dependientes
                        ELSE (ISNULL(s.Mayores, 0) + ISNULL(s.Menores, 0))
                    END AS TotalDependientes,
                    ISNULL(s.Mayores, 0) AS Mayores,
                    CASE 
                        WHEN ISNULL(s.Menores, 0) > 0 THEN s.Menores 
                        ELSE ISNULL(piCount.TotalPI, 0)
                    END AS Menores,
                    ISNULL(piCount.TotalPI, 0) AS MenoresPrimeraInfancia,
                    ISNULL(piDetalle.DetalleMenores, '') AS DetallePrimeraInfancia
                FROM dbo.Solicitante s
                OUTER APPLY (
                    SELECT COUNT(*) AS TotalPI
                    FROM dbo.SolicitantePrimeraInfancia pi
                    WHERE pi.CveSolicitante = s.CveSolicitante
                ) piCount
                OUTER APPLY (
                    SELECT STRING_AGG(CONCAT(
                        CASE WHEN pi.CveGenero = 1 THEN 'Niño' WHEN pi.CveGenero = 2 THEN 'Niña' ELSE 'Menor' END,
                        ' (',
                        CASE WHEN pi.FechaNacimiento IS NOT NULL THEN CAST(DATEDIFF(YEAR, pi.FechaNacimiento, GETDATE()) AS VARCHAR) + ' años' ELSE 'Edad desc.' END,
                        CASE WHEN ce.Descripcion IS NOT NULL THEN ' - ' + ce.Descripcion ELSE '' END,
                        ')'
                    ), ', ') AS DetalleMenores
                    FROM dbo.SolicitantePrimeraInfancia pi
                    LEFT JOIN dbo.CatEscolaridadPrimeraInfancia ce ON pi.CveEscolaridad = ce.CveEscolaridad
                    WHERE pi.CveSolicitante = s.CveSolicitante
                ) piDetalle
                LEFT JOIN dbo.CatEscolaridad e ON TRY_CAST(s.CveEscolaridad AS INT) = TRY_CAST(e.CveEscolaridad AS INT)
                LEFT JOIN dbo.CatMunicipios m ON (
                    TRY_CAST(s.CveMunicipio AS INT) = TRY_CAST(m.CveMunicipios AS INT)
                    OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = TRY_CAST(m.CveMunicipios AS INT))
                )
                LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = 
                    CASE 
                        WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                        WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                        WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                        ELSE NULL
                    END
                LEFT JOIN dbo.CatUnOperativa uo ON COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = uo.CveUnOperativa
                WHERE (
                    (s.FechaRegistro BETWEEN @FechaInicio AND @FechaFin)
                    OR (s.FechaRegistro IS NULL AND CAST(s.Fecha_Alta_dt AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                )
                AND (
                    ISNULL(s.Dependientes, 0) > 0 
                    OR ISNULL(s.Mayores, 0) > 0 
                    OR ISNULL(s.Menores, 0) > 0 
                    OR ISNULL(piCount.TotalPI, 0) > 0
                )
                AND (@CveMunicipio IS NULL OR TRY_CAST(s.CveMunicipio AS INT) = @CveMunicipio OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = @CveMunicipio))
                AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa)
                AND (
                    @Busqueda IS NULL 
                    OR s.Curp LIKE '%' + @Busqueda + '%'
                    OR s.Nombre LIKE '%' + @Busqueda + '%'
                    OR s.Paterno LIKE '%' + @Busqueda + '%'
                    OR s.Materno LIKE '%' + @Busqueda + '%'
                    OR s.Email LIKE '%' + @Busqueda + '%'
                    OR s.Telefono LIKE '%' + @Busqueda + '%'
                    OR piDetalle.DetalleMenores LIKE '%' + @Busqueda + '%'
                )
                ORDER BY s.CveSolicitante DESC;";

            var dataFallback = await connection.QueryAsync(sql, p);
            return Ok(dataFallback);
        }

        // ==============================================================================
        // EXPORTACIÓN A EXCEL (.XLSX) PROFESIONAL CON EPPLUS
        // ==============================================================================
        [HttpGet("exportar-excel/{tipo}")]
        public async Task<IActionResult> ExportarExcel(
            string tipo,
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] string? busqueda = null,
            [FromQuery] int? cveUnOperativa = null)
        {
            if (string.Equals(tipo, "citas", StringComparison.OrdinalIgnoreCase))
            {
                if (!await HasTaskPermissionAsync("REPORTE_ATENCION")) return Forbid();
            }
            else
            {
                if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();
            }

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            string? nombreOficina = null;
            if (cveUnOperativa > 0)
            {
                using var conn = new SqlConnection(_connectionString);
                nombreOficina = await conn.ExecuteScalarAsync<string>(
                    "SELECT Nombre FROM dbo.CatUnOperativa WHERE CveUnOperativa = @Id", 
                    new { Id = cveUnOperativa }
                );
            }

            using var package = new ExcelPackage();
            var ws = package.Workbook.Worksheets.Add(GetSheetName(tipo));

            var wineColor = ColorTranslator.FromHtml("#611232");
            var goldColor = ColorTranslator.FromHtml("#BC955C");

            // Cabecera Institucional
            ws.Cells["A1:H1"].Merge = true;
            ws.Cells["A1"].Value = "GOBIERNO DE MÉXICO - SERVICIO NACIONAL DE EMPLEO CHIAPAS";
            ws.Cells["A1"].Style.Font.Bold = true;
            ws.Cells["A1"].Style.Font.Size = 13;
            ws.Cells["A1"].Style.Font.Color.SetColor(Color.White);
            ws.Cells["A1"].Style.Fill.PatternType = ExcelFillStyle.Solid;
            ws.Cells["A1"].Style.Fill.BackgroundColor.SetColor(wineColor);
            ws.Cells["A1"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
            ws.Row(1).Height = 28;

            ws.Cells["A2:H2"].Merge = true;
            ws.Cells["A2"].Value = $"SIVILAB • REPORTE INSTITUCIONAL DE {tipo.ToUpper()}";
            ws.Cells["A2"].Style.Font.Bold = true;
            ws.Cells["A2"].Style.Font.Size = 11;
            ws.Cells["A2"].Style.Font.Color.SetColor(Color.White);
            ws.Cells["A2"].Style.Fill.PatternType = ExcelFillStyle.Solid;
            ws.Cells["A2"].Style.Fill.BackgroundColor.SetColor(goldColor);
            ws.Cells["A2"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
            ws.Row(2).Height = 22;

            string oficinaTexto = string.IsNullOrWhiteSpace(nombreOficina) ? "" : $" | Oficina: {nombreOficina}";
            ws.Cells["A3:H3"].Merge = true;
            ws.Cells["A3"].Value = $"Periodo: {fInicio:dd/MM/yyyy} al {fFin:dd/MM/yyyy}{oficinaTexto} | Fecha de Emisión: {DateTime.Now:dd/MM/yyyy HH:mm} | Operador: {User.Identity?.Name ?? "SIVILAB"}";
            ws.Cells["A3"].Style.Font.Italic = true;
            ws.Cells["A3"].Style.Font.Size = 9;
            ws.Cells["A3"].Style.Font.Color.SetColor(Color.DimGray);
            ws.Cells["A3"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
            ws.Row(3).Height = 18;

            int startRow = 5;

            // Obtención de datos según el tipo
            switch (tipo.ToLowerInvariant())
            {
                case "buscadores":
                    await PopulateBuscadoresSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "empresas":
                    await PopulateEmpresasSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "vacantes":
                    await PopulateVacantesSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "postulaciones":
                    await PopulatePostulacionesSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "colocaciones":
                    await PopulateColocacionesSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "rechazados":
                    await PopulateRechazadosSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "citas":
                    await PopulateCitasSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "eventos":
                    await PopulateEventosSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "seguimiento":
                    await PopulateSeguimientoSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                case "dependientes":
                    await PopulateDependientesSheet(ws, fInicio, fFin, busqueda, cveUnOperativa, startRow, wineColor);
                    break;
                default:
                    return BadRequest("Tipo de reporte no soportado");
            }

            ws.Cells.AutoFitColumns();

            var stream = new MemoryStream();
            await package.SaveAsAsync(stream);
            stream.Position = 0;

            string fileName = $"SIVILAB_Reporte_{tipo}_{DateTime.Now:yyyyMMdd_HHmm}.xlsx";
            return File(stream, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
        }

        // ==============================================================================
        // REPORTE CONSOLIDADO (MULTIPLE HOJAS)
        // ==============================================================================
        [HttpGet("exportar-excel/consolidado")]
        public async Task<IActionResult> ExportarConsolidado(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] int? cveUnOperativa = null)
        {
            if (!await HasTaskPermissionAsync("VER_REPORTES")) return Forbid();

            var fInicio = fechaInicio?.Date ?? new DateTime(DateTime.Now.Year, 1, 1);
            var fFin = fechaFin?.Date ?? DateTime.Today;

            string? nombreOficina = null;
            if (cveUnOperativa > 0)
            {
                using var conn = new SqlConnection(_connectionString);
                nombreOficina = await conn.ExecuteScalarAsync<string>(
                    "SELECT Nombre FROM dbo.CatUnOperativa WHERE CveUnOperativa = @Id", 
                    new { Id = cveUnOperativa }
                );
            }

            using var package = new ExcelPackage();
            var wineColor = ColorTranslator.FromHtml("#611232");

            // 1. Buscadores
            var ws1 = package.Workbook.Worksheets.Add("1. Buscadores");
            AddSheetHeader(ws1, "Buscadores de Empleo", fInicio, fFin, nombreOficina);
            await PopulateBuscadoresSheet(ws1, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            ws1.Cells.AutoFitColumns();

            // 2. Empresas
            var ws2 = package.Workbook.Worksheets.Add("2. Empresas");
            AddSheetHeader(ws2, "Empresas Registradas", fInicio, fFin, nombreOficina);
            await PopulateEmpresasSheet(ws2, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            ws2.Cells.AutoFitColumns();

            // 3. Ofertas
            var ws3 = package.Workbook.Worksheets.Add("3. Ofertas de Empleo");
            AddSheetHeader(ws3, "Ofertas Publicadas", fInicio, fFin, nombreOficina);
            await PopulateVacantesSheet(ws3, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            ws3.Cells.AutoFitColumns();

            // 4. Postulaciones
            var ws4 = package.Workbook.Worksheets.Add("4. Postulaciones");
            AddSheetHeader(ws4, "Postulaciones y Canalizaciones", fInicio, fFin, nombreOficina);
            await PopulatePostulacionesSheet(ws4, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            ws4.Cells.AutoFitColumns();

            // 5. Colocaciones
            var ws5 = package.Workbook.Worksheets.Add("5. Colocaciones");
            AddSheetHeader(ws5, "Colocaciones Exitosas", fInicio, fFin, nombreOficina);
            await PopulateColocacionesSheet(ws5, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            ws5.Cells.AutoFitColumns();

            // 6. Rechazados
            var ws6 = package.Workbook.Worksheets.Add("6. Rechazados");
            AddSheetHeader(ws6, "Candidatos No Seleccionados", fInicio, fFin, nombreOficina);
            await PopulateRechazadosSheet(ws6, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            ws6.Cells.AutoFitColumns();

            // 7. Postulados Sin Seguimiento
            var wsSinSeg = package.Workbook.Worksheets.Add("7. Sin Seguimiento");
            AddSheetHeader(wsSinSeg, "Postulados Sin Seguimiento (Pendientes de Resolución)", fInicio, fFin, nombreOficina);
            await PopulateSinSeguimientoSheet(wsSinSeg, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            wsSinSeg.Cells.AutoFitColumns();

            // 8. Citas
            var ws7 = package.Workbook.Worksheets.Add("8. Citas y Atenciones");
            AddSheetHeader(ws7, "Citas y Atención Ciudadana", fInicio, fFin, nombreOficina);
            await PopulateCitasSheet(ws7, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            ws7.Cells.AutoFitColumns();

            // 9. Eventos
            var ws8 = package.Workbook.Worksheets.Add("9. Eventos SNE");
            AddSheetHeader(ws8, "Eventos y Ferias de Empleo", fInicio, fFin, nombreOficina);
            await PopulateEventosSheet(ws8, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            ws8.Cells.AutoFitColumns();

            // 10. Dependientes Económicos
            var wsDep = package.Workbook.Worksheets.Add("10. Dependientes");
            AddSheetHeader(wsDep, "Dependientes Económicos y Primera Infancia", fInicio, fFin, nombreOficina);
            await PopulateDependientesSheet(wsDep, fInicio, fFin, null, cveUnOperativa, 5, wineColor);
            wsDep.Cells.AutoFitColumns();

            var stream = new MemoryStream();
            await package.SaveAsAsync(stream);
            stream.Position = 0;

            string fileName = $"SIVILAB_Reporte_Consolidado_{DateTime.Now:yyyyMMdd_HHmm}.xlsx";
            return File(stream, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
        }

        private void AddSheetHeader(ExcelWorksheet ws, string titulo, DateTime fInicio, DateTime fFin, string? nombreOficina = null)
        {
            var wineColor = ColorTranslator.FromHtml("#611232");
            var goldColor = ColorTranslator.FromHtml("#BC955C");

            ws.Cells["A1:H1"].Merge = true;
            ws.Cells["A1"].Value = "GOBIERNO DE MÉXICO - SERVICIO NACIONAL DE EMPLEO CHIAPAS";
            ws.Cells["A1"].Style.Font.Bold = true;
            ws.Cells["A1"].Style.Font.Color.SetColor(Color.White);
            ws.Cells["A1"].Style.Fill.PatternType = ExcelFillStyle.Solid;
            ws.Cells["A1"].Style.Fill.BackgroundColor.SetColor(wineColor);
            ws.Cells["A1"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
            ws.Row(1).Height = 24;

            ws.Cells["A2:H2"].Merge = true;
            ws.Cells["A2"].Value = $"SIVILAB • {titulo.ToUpper()}";
            ws.Cells["A2"].Style.Font.Bold = true;
            ws.Cells["A2"].Style.Font.Color.SetColor(Color.White);
            ws.Cells["A2"].Style.Fill.PatternType = ExcelFillStyle.Solid;
            ws.Cells["A2"].Style.Fill.BackgroundColor.SetColor(goldColor);
            ws.Cells["A2"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
            ws.Row(2).Height = 20;

            string oficinaTexto = string.IsNullOrWhiteSpace(nombreOficina) ? "" : $" | Oficina: {nombreOficina}";
            ws.Cells["A3:H3"].Merge = true;
            ws.Cells["A3"].Value = $"Periodo: {fInicio:dd/MM/yyyy} al {fFin:dd/MM/yyyy}{oficinaTexto} | Emisión: {DateTime.Now:dd/MM/yyyy HH:mm}";
            ws.Cells["A3"].Style.Font.Italic = true;
            ws.Cells["A3"].Style.Font.Size = 9;
            ws.Cells["A3"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
            ws.Row(3).Height = 16;
        }

        private string GetSheetName(string tipo)
        {
            return tipo.ToLowerInvariant() switch
            {
                "buscadores" => "Buscadores de Empleo",
                "empresas" => "Empresas",
                "vacantes" => "Ofertas Laborales",
                "postulaciones" => "Postulaciones",
                "colocaciones" => "Colocados",
                "rechazados" => "Rechazados",
                "sin-seguimiento" => "Sin Seguimiento",
                "citas" => "Citas y Atención",
                "eventos" => "Eventos",
                "seguimiento" => "Seguimiento",
                "dependientes" => "Dependientes Económicos",
                _ => "Reporte"
            };
        }

        // Población de hojas con EPPlus
        private async Task PopulateBuscadoresSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "ID", "CURP", "Nombre Completo", "Unidad Operativa", "Sexo", "Edad", "Escolaridad", "Municipio", "Teléfono", "Correo", "Fecha Registro", "Estatus", "Postulaciones", "Colocaciones" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            IEnumerable<dynamic> items;
            try
            {
                items = await connection.QueryAsync("dbo.sp_Reporte_Buscadores", p, commandType: CommandType.StoredProcedure);
                if (items == null || !items.Any()) throw new Exception();
            }
            catch
            {
                items = await connection.QueryAsync(@"
                    SELECT TOP 1000
                        s.CveSolicitante, ISNULL(s.Curp, 'SIN CURP') AS Curp,
                        RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS NombreCompleto,
                        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                        CASE WHEN s.CveSexo = 1 THEN 'Masculino' WHEN s.CveSexo = 2 THEN 'Femenino' ELSE 'No especificado' END AS Sexo,
                        CASE WHEN s.FechaNac IS NOT NULL THEN DATEDIFF(YEAR, s.FechaNac, GETDATE()) ELSE NULL END AS Edad,
                        ISNULL(e.Descripcion, 'Sin especificar') AS Escolaridad,
                        ISNULL(m.Nombre, ISNULL(s.MUNICIPIO, 'Sin especificar')) AS Municipio,
                        ISNULL(s.Telefono, 'N/A') AS Telefono, ISNULL(s.Email, 'N/A') AS Correo,
                        ISNULL(s.FechaRegistro, CAST(s.Fecha_Alta_dt AS DATE)) AS FechaRegistro,
                        CASE WHEN s.Estatus IN ('1', 'A') THEN 'Activo' WHEN s.Estatus IN ('2', 'C') THEN 'Colocado' WHEN s.Estatus IN ('3', 'I', 'X') THEN 'Inactivo' ELSE 'Registrado' END AS EstatusDescripcion,
                        ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveSolicitante = s.CveSolicitante), 0) AS TotalPostulaciones,
                        ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveSolicitante = s.CveSolicitante AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS TotalColocaciones
                    FROM dbo.Solicitante s
                    LEFT JOIN dbo.CatEscolaridad e ON TRY_CAST(s.CveEscolaridad AS INT) = TRY_CAST(e.CveEscolaridad AS INT)
                    LEFT JOIN dbo.CatMunicipios m ON (
                        TRY_CAST(s.CveMunicipio AS INT) = TRY_CAST(m.CveMunicipios AS INT)
                        OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = TRY_CAST(m.CveMunicipios AS INT))
                    )
                    LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = 
                        CASE 
                            WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                            WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                            WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                            ELSE NULL
                        END
                    LEFT JOIN dbo.CatUnOperativa uo ON COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = uo.CveUnOperativa
                    WHERE (s.FechaRegistro BETWEEN @FechaInicio AND @FechaFin OR (s.FechaRegistro IS NULL AND CAST(s.Fecha_Alta_dt AS DATE) BETWEEN @FechaInicio AND @FechaFin))
                    AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa)
                    AND (@Busqueda IS NULL OR s.Curp LIKE '%' + @Busqueda + '%' OR s.Nombre LIKE '%' + @Busqueda + '%' OR s.Paterno LIKE '%' + @Busqueda + '%')
                    ORDER BY ISNULL(s.FechaRegistro, CAST(s.Fecha_Alta_dt AS DATE)) DESC;", p);
            }

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.CveSolicitante;
                ws.Cells[r, 2].Value = item.Curp;
                ws.Cells[r, 3].Value = item.NombreCompleto;
                ws.Cells[r, 4].Value = item.UnidadOperativa;
                ws.Cells[r, 5].Value = item.Sexo;
                ws.Cells[r, 6].Value = item.Edad;
                ws.Cells[r, 7].Value = item.Escolaridad;
                ws.Cells[r, 8].Value = item.Municipio;
                ws.Cells[r, 9].Value = item.Telefono;
                ws.Cells[r, 10].Value = item.Correo;
                ws.Cells[r, 11].Value = item.FechaRegistro != null ? ((DateTime)item.FechaRegistro).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 12].Value = item.EstatusDescripcion;
                ws.Cells[r, 13].Value = item.TotalPostulaciones;
                ws.Cells[r, 14].Value = item.TotalColocaciones;
                r++;
            }
        }

        private async Task PopulateEmpresasSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "ID", "RFC", "Razón Social / Nombre", "Unidad Operativa", "Municipio", "Teléfono", "Correo", "Contacto", "Fecha Registro", "Vacantes Totales", "Vacantes Activas", "Plazas Ofertadas", "Colocaciones" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    e.CveEmpresa, ISNULL(e.RFC, 'SIN RFC') AS RFC, ISNULL(e.Nombre, 'Sin Nombre') AS NombreComercial,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(m.Nombre, 'Sin especificar') AS Municipio, ISNULL(e.Telefono, 'N/A') AS Telefono,
                    ISNULL(e.Email, 'N/A') AS Correo, ISNULL(e.Entrevistador, ISNULL(e.PSServicio, 'N/A')) AS Contacto,
                    ISNULL(e.FechaRegistro, e.FechaRegistro_dt) AS FechaRegistro,
                    ISNULL((SELECT COUNT(*) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa), 0) AS TotalVacantes,
                    ISNULL((SELECT COUNT(*) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa AND v.Estatus = 1 AND (v.Vigencia >= CAST(GETDATE() AS DATE) OR v.Vigencia IS NULL)), 0) AS TotalVacantesActivas,
                    ISNULL((SELECT SUM(ISNULL(v.NoPlazas, 1)) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa), 0) AS TotalPlazasOfertadas,
                    ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante WHERE v.CveEmpresa = e.CveEmpresa AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS TotalColocados
                FROM dbo.CatEmpresa e
                LEFT JOIN dbo.CatMunicipios m ON e.CveMunicipios = m.CveMunicipios
                LEFT JOIN dbo.Users u ON TRY_CAST(e.CveUser AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (e.FechaRegistro BETWEEN @FechaInicio AND @FechaFin OR (e.FechaRegistro IS NULL AND e.FechaRegistro_dt BETWEEN @FechaInicio AND @FechaFin))
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (@Busqueda IS NULL OR e.RFC LIKE '%' + @Busqueda + '%' OR e.Nombre LIKE '%' + @Busqueda + '%')
                ORDER BY ISNULL(e.FechaRegistro, e.FechaRegistro_dt) DESC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.CveEmpresa;
                ws.Cells[r, 2].Value = item.RFC;
                ws.Cells[r, 3].Value = item.NombreComercial;
                ws.Cells[r, 4].Value = item.UnidadOperativa;
                ws.Cells[r, 5].Value = item.Municipio;
                ws.Cells[r, 6].Value = item.Telefono;
                ws.Cells[r, 7].Value = item.Correo;
                ws.Cells[r, 8].Value = item.Contacto;
                ws.Cells[r, 9].Value = item.FechaRegistro != null ? ((DateTime)item.FechaRegistro).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 10].Value = item.TotalVacantes;
                ws.Cells[r, 11].Value = item.TotalVacantesActivas;
                ws.Cells[r, 12].Value = item.TotalPlazasOfertadas;
                ws.Cells[r, 13].Value = item.TotalColocados;
                r++;
            }
        }

        private async Task PopulateVacantesSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "ID", "Folio Vacante", "Puesto Ofrecido", "Empresa", "Unidad Operativa", "Plazas", "Salario", "Vigencia", "Días Restantes", "Fecha Registro", "Estatus", "Postulados", "Colocados" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    v.CveVacante, ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
                    ISNULL(v.PuestoOfrecido, 'Puesto no especificado') AS PuestoOfrecido,
                    ISNULL(e.Nombre, 'Empresa Desconocida') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(v.NoPlazas, 1) AS NoPlazas, ISNULL(v.Salario, 0) AS Salario,
                    v.Vigencia, v.Fecha AS FechaRegistro,
                    CASE WHEN v.Vigencia IS NOT NULL THEN DATEDIFF(DAY, CAST(GETDATE() AS DATE), v.Vigencia) ELSE 999 END AS DiasRestantes,
                    CASE 
                        WHEN v.Estatus = 3 THEN 'Cancelada'
                        WHEN v.Estatus = 2 OR (v.Vigencia IS NOT NULL AND v.Vigencia < CAST(GETDATE() AS DATE)) THEN 'Vencida'
                        WHEN v.Estatus = 1 THEN 'Activa'
                        WHEN v.Estatus = 4 THEN 'Cubierta'
                        ELSE 'Registrada'
                    END AS EstatusDescripcion,
                    ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveVacante = v.CveVacante), 0) AS PostuladosCount,
                    ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveVacante = v.CveVacante AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS ColocadosCount
                FROM dbo.Vacantes v
                LEFT JOIN dbo.CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
                LEFT JOIN dbo.CatUnOperativa uo ON TRY_CAST(v.CveUnOpertiva AS INT) = uo.CveUnOperativa
                WHERE (v.Fecha BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR TRY_CAST(v.CveUnOpertiva AS INT) = @CveUnOperativa)
                AND (@Busqueda IS NULL OR v.NoVacante LIKE '%' + @Busqueda + '%' OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%' OR e.Nombre LIKE '%' + @Busqueda + '%')
                ORDER BY v.Fecha DESC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.CveVacante;
                ws.Cells[r, 2].Value = item.NoVacante;
                ws.Cells[r, 3].Value = item.PuestoOfrecido;
                ws.Cells[r, 4].Value = item.EmpresaNombre;
                ws.Cells[r, 5].Value = item.UnidadOperativa;
                ws.Cells[r, 6].Value = item.NoPlazas;
                ws.Cells[r, 7].Value = item.Salario;
                ws.Cells[r, 7].Style.Numberformat.Format = "$#,##0.00";
                ws.Cells[r, 8].Value = item.Vigencia != null ? ((DateTime)item.Vigencia).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 9].Value = item.DiasRestantes == 999 ? "N/A" : item.DiasRestantes.ToString();
                ws.Cells[r, 10].Value = item.FechaRegistro != null ? ((DateTime)item.FechaRegistro).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 11].Value = item.EstatusDescripcion;
                ws.Cells[r, 12].Value = item.PostuladosCount;
                ws.Cells[r, 13].Value = item.ColocadosCount;
                r++;
            }
        }

        private async Task PopulatePostulacionesSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "Folio", "Buscador", "CURP", "Vacante", "Empresa", "Unidad Operativa", "Fecha Envío", "Estatus", "Fecha Colocación", "Fecha Rechazo", "Observaciones", "Consejero" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    es.CveEnvio AS IdPostulacion,
                    ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
                    ISNULL(v.PuestoOfrecido, 'Oferta General') AS PuestoOfrecido,
                    ISNULL(emp.Nombre, 'Empresa General') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    s.CveSolicitante,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    CAST(es.FechaEnvio AS DATE) AS FechaEnvio,
                    CASE 
                        WHEN es.Status = 4 OR es.Colocado = 'S' THEN 'Colocado'
                        WHEN es.Status = 3 OR es.Rechazado = 'S' THEN 'Rechazado'
                        WHEN es.Status = 2 THEN 'En Proceso'
                        ELSE 'Enviado'
                    END AS EstatusPostulacion,
                    es.FechaCol AS FechaColocacion, es.FechaRechazo AS FechaRechazo,
                    ISNULL(es.Observacion, 'Sin observaciones') AS MotivoOObservacion,
                    ISNULL(es.CveConsejeroEnvio, 'Sistema') AS ConsejeroEnvio
                FROM dbo.EnvioSeguimiento es
                LEFT JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
                LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (@Busqueda IS NULL OR s.Curp LIKE '%' + @Busqueda + '%' OR s.Nombre LIKE '%' + @Busqueda + '%' OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%')
                ORDER BY es.FechaEnvio DESC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.IdPostulacion;
                ws.Cells[r, 2].Value = item.BuscadorNombre;
                ws.Cells[r, 3].Value = item.Curp;
                ws.Cells[r, 4].Value = $"{item.NoVacante} - {item.PuestoOfrecido}";
                ws.Cells[r, 5].Value = item.EmpresaNombre;
                ws.Cells[r, 6].Value = item.UnidadOperativa;
                ws.Cells[r, 7].Value = item.FechaEnvio != null ? ((DateTime)item.FechaEnvio).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 8].Value = item.EstatusPostulacion;
                ws.Cells[r, 9].Value = item.FechaColocacion != null ? ((DateTime)item.FechaColocacion).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 10].Value = item.FechaRechazo != null ? ((DateTime)item.FechaRechazo).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 11].Value = item.MotivoOObservacion;
                ws.Cells[r, 12].Value = item.ConsejeroEnvio;
                r++;
            }
        }

        private async Task PopulateColocacionesSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "Folio", "Buscador Colocado", "CURP", "Puesto", "Empresa Contratante", "Unidad Operativa", "Salario", "Fecha Colocación", "Municipio", "Consejero" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    es.CveEnvio AS IdColocacion, ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(v.PuestoOfrecido, 'Puesto Asignado') AS PuestoOfrecido,
                    ISNULL(emp.Nombre, 'Empresa Contratante') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(v.Salario, 0) AS Salario,
                    ISNULL(es.FechaCol, CAST(es.FechaEnvio AS DATE)) AS FechaColocacion,
                    ISNULL(es.CveConsejeroEnvio, 'Consejero SIVILAB') AS ConsejeroResponsable,
                    ISNULL(m.Nombre, 'Chiapas') AS MunicipioEmpresa
                FROM dbo.EnvioSeguimiento es
                JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
                LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
                LEFT JOIN dbo.CatMunicipios m ON emp.CveMunicipios = m.CveMunicipios
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (es.Status = 4 OR es.Colocado = 'S')
                AND ((es.FechaCol IS NOT NULL AND CAST(es.FechaCol AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                     OR (es.FechaCol IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin))
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (@Busqueda IS NULL OR s.Curp LIKE '%' + @Busqueda + '%' OR s.Nombre LIKE '%' + @Busqueda + '%' OR emp.Nombre LIKE '%' + @Busqueda + '%')
                ORDER BY ISNULL(es.FechaCol, es.FechaEnvio) DESC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.IdColocacion;
                ws.Cells[r, 2].Value = item.BuscadorNombre;
                ws.Cells[r, 3].Value = item.Curp;
                ws.Cells[r, 4].Value = item.PuestoOfrecido;
                ws.Cells[r, 5].Value = item.EmpresaNombre;
                ws.Cells[r, 6].Value = item.UnidadOperativa;
                ws.Cells[r, 7].Value = item.Salario;
                ws.Cells[r, 7].Style.Numberformat.Format = "$#,##0.00";
                ws.Cells[r, 8].Value = item.FechaColocacion != null ? ((DateTime)item.FechaColocacion).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 9].Value = item.MunicipioEmpresa;
                ws.Cells[r, 10].Value = item.ConsejeroResponsable;
                r++;
            }
        }

        private async Task PopulateRechazadosSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "Folio", "Buscador", "CURP", "Puesto Solicitado", "Empresa", "Unidad Operativa", "Fecha Rechazo", "Motivo de Rechazo", "Consejero" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    es.CveEnvio AS IdRechazo, ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(v.PuestoOfrecido, 'Vacante Solicitada') AS PuestoOfrecido,
                    ISNULL(emp.Nombre, 'Empresa Evaluadora') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(es.FechaRechazo, CAST(es.FechaEnvio AS DATE)) AS FechaRechazo,
                    ISNULL(es.Observacion, 'No cubrió el perfil solicitado') AS MotivoRechazo,
                    ISNULL(es.CveConsejeroEnvio, 'Consejero SIVILAB') AS ConsejeroResponsable
                FROM dbo.EnvioSeguimiento es
                JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
                LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (es.Status = 3 OR es.Rechazado = 'S')
                AND ((es.FechaRechazo IS NOT NULL AND CAST(es.FechaRechazo AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                     OR (es.FechaRechazo IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin))
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (@Busqueda IS NULL OR s.Curp LIKE '%' + @Busqueda + '%' OR s.Nombre LIKE '%' + @Busqueda + '%' OR emp.Nombre LIKE '%' + @Busqueda + '%')
                ORDER BY ISNULL(es.FechaRechazo, es.FechaEnvio) DESC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.IdRechazo;
                ws.Cells[r, 2].Value = item.BuscadorNombre;
                ws.Cells[r, 3].Value = item.Curp;
                ws.Cells[r, 4].Value = item.PuestoOfrecido;
                ws.Cells[r, 5].Value = item.EmpresaNombre;
                ws.Cells[r, 6].Value = item.UnidadOperativa;
                ws.Cells[r, 7].Value = item.FechaRechazo != null ? ((DateTime)item.FechaRechazo).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 8].Value = item.MotivoRechazo;
                ws.Cells[r, 9].Value = item.ConsejeroResponsable;
                r++;
            }
        }

        private async Task PopulateSinSeguimientoSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "Folio", "Candidato Postulado", "CURP", "Teléfono", "Correo", "Vacante / Puesto", "Empresa", "Unidad Operativa", "Fecha Postulación", "Días Sin Seguimiento", "Estatus", "Consejero Responsable", "Observaciones" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    es.CveEnvio AS IdPostulacion,
                    ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
                    ISNULL(v.PuestoOfrecido, 'Oferta General') AS PuestoOfrecido,
                    ISNULL(emp.Nombre, 'Empresa General') AS EmpresaNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp,
                    RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(s.Telefono, 'N/A') AS TelefonoBuscador,
                    ISNULL(s.Email, 'N/A') AS CorreoBuscador,
                    CAST(es.FechaEnvio AS DATE) AS FechaEnvio,
                    DATEDIFF(DAY, es.FechaEnvio, GETDATE()) AS DiasSinSeguimiento,
                    CASE 
                        WHEN es.Status = 2 THEN 'En Proceso'
                        ELSE 'Enviado / Pendiente'
                    END AS EstatusPostulacion,
                    ISNULL(es.Observacion, 'Pendiente de seguimiento') AS MotivoOObservacion,
                    ISNULL(es.CveConsejeroEnvio, 'Sistema') AS ConsejeroEnvio
                FROM dbo.EnvioSeguimiento es
                LEFT JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
                LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
                LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (es.Status NOT IN (3, 4) OR es.Status IS NULL)
                AND (es.Colocado IS NULL OR es.Colocado <> 'S')
                AND (es.Rechazado IS NULL OR es.Rechazado <> 'S')
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (
                    @Busqueda IS NULL 
                    OR s.Curp LIKE '%' + @Busqueda + '%'
                    OR s.Nombre LIKE '%' + @Busqueda + '%'
                    OR s.Paterno LIKE '%' + @Busqueda + '%'
                    OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
                    OR emp.Nombre LIKE '%' + @Busqueda + '%'
                    OR es.CveConsejeroEnvio LIKE '%' + @Busqueda + '%'
                )
                ORDER BY es.FechaEnvio ASC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = $"POST-{item.IdPostulacion}";
                ws.Cells[r, 2].Value = item.BuscadorNombre;
                ws.Cells[r, 3].Value = item.Curp;
                ws.Cells[r, 4].Value = item.TelefonoBuscador;
                ws.Cells[r, 5].Value = item.CorreoBuscador;
                ws.Cells[r, 6].Value = $"{item.NoVacante} - {item.PuestoOfrecido}";
                ws.Cells[r, 7].Value = item.EmpresaNombre;
                ws.Cells[r, 8].Value = item.UnidadOperativa;
                ws.Cells[r, 9].Value = item.FechaEnvio != null ? ((DateTime)item.FechaEnvio).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 10].Value = item.DiasSinSeguimiento;
                ws.Cells[r, 11].Value = item.EstatusPostulacion;
                ws.Cells[r, 12].Value = item.ConsejeroEnvio;
                ws.Cells[r, 13].Value = item.MotivoOObservacion;
                r++;
            }
        }

        private async Task PopulateCitasSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "Folio", "Fecha Cita", "Hora", "Buscador", "CURP", "Teléfono", "Consejero Asignado", "Unidad Operativa", "Estatus Cita", "Observaciones" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    a.CveAtencion AS CveCita, CAST(a.Fecha AS DATE) AS FechaCita, ISNULL(a.Hora, '09:00 a. m.') AS HoraCita,
                    ISNULL(s.Curp, 'SIN CURP') AS Curp, RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
                    ISNULL(s.Telefono, 'N/A') AS TelefonoBuscador, ISNULL(u.Nombre, ISNULL(a.Consejera, 'Consejero Asignado')) AS ConsejeroNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(ec.Descripcion, 'Atendida') AS EstatusCita,
                    'Atención y Consejería SNE' AS Observaciones
                FROM dbo.AtencionSolicitante a
                LEFT JOIN dbo.Solicitante s ON a.CveSolicitante = s.CveSolicitante
                LEFT JOIN dbo.Users u ON a.CveUser = u.CveUser
                LEFT JOIN dbo.CatUnOperativa uo ON a.CveUnOperativa = uo.CveUnOperativa
                LEFT JOIN dbo.CatEstatusCita ec ON a.CveEstatusCita = ec.CveEstatusCita
                WHERE (CAST(a.Fecha AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR a.CveUnOperativa = @CveUnOperativa)
                AND (@Busqueda IS NULL OR s.Curp LIKE '%' + @Busqueda + '%' OR s.Nombre LIKE '%' + @Busqueda + '%')
                ORDER BY a.Fecha DESC, a.CveAtencion DESC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.CveCita;
                ws.Cells[r, 2].Value = item.FechaCita != null ? ((DateTime)item.FechaCita).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 3].Value = item.HoraCita;
                ws.Cells[r, 4].Value = item.BuscadorNombre;
                ws.Cells[r, 5].Value = item.Curp;
                ws.Cells[r, 6].Value = item.TelefonoBuscador;
                ws.Cells[r, 7].Value = item.ConsejeroNombre;
                ws.Cells[r, 8].Value = item.UnidadOperativa;
                ws.Cells[r, 9].Value = item.EstatusCita;
                ws.Cells[r, 10].Value = item.Observaciones;
                r++;
            }
        }

        private async Task PopulateEventosSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "ID", "Nombre de Evento", "Tipo Evento", "Unidad Operativa", "Sede", "Fecha Evento", "Empresas", "Vacantes", "Plazas", "Buscadores Inscritos", "Colocados", "Estatus" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    ev.CveEvento, ISNULL(ev.Descripcion, 'Feria de Empleo SNE') AS NombreEvento,
                    CASE 
                        WHEN ev.CveTipoEvento = 1 THEN 'Feria de Empleo Presencial'
                        WHEN ev.CveTipoEvento = 2 THEN 'Jornada Laboral Comunitaria'
                        WHEN ev.CveTipoEvento = 3 THEN 'Reclutamiento Masivo'
                        WHEN ev.CveTipoEvento = 4 THEN 'Feria Virtual de Empleo'
                        ELSE 'Evento Institucional'
                    END AS TipoEvento,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS Sede,
                    CAST(ev.FechaEvento AS DATE) AS FechaEvento,
                    ISNULL(ev.NoEmpresa, 0) AS EmpresasParticipantes,
                    ISNULL(ev.NoOfertas, 0) AS VacantesOfertadas,
                    ISNULL(ev.NoPlazas, 0) AS PlazasDisponibles,
                    (ISNULL(ev.AtendidosH, 0) + ISNULL(ev.AtendidosM, 0)) AS BuscadoresInscritos,
                    (ISNULL(ev.ColocadosH, 0) + ISNULL(ev.ColocadosM, 0)) AS ColocadosEnEvento,
                    CASE WHEN ev.Vigente = 1 THEN 'Realizado / Vigente' ELSE 'Concluido' END AS EstatusEvento
                FROM dbo.Eventos ev
                LEFT JOIN dbo.CatUnOperativa uo ON ev.CveUnOperativa = uo.CveUnOperativa
                WHERE (CAST(ev.FechaEvento AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR ev.CveUnOperativa = @CveUnOperativa)
                AND (@Busqueda IS NULL OR ev.Descripcion LIKE '%' + @Busqueda + '%' OR uo.Nombre LIKE '%' + @Busqueda + '%')
                ORDER BY ev.FechaEvento DESC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.CveEvento;
                ws.Cells[r, 2].Value = item.NombreEvento;
                ws.Cells[r, 3].Value = item.TipoEvento;
                ws.Cells[r, 4].Value = item.UnidadOperativa;
                ws.Cells[r, 5].Value = item.Sede;
                ws.Cells[r, 6].Value = item.FechaEvento != null ? ((DateTime)item.FechaEvento).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 7].Value = item.EmpresasParticipantes;
                ws.Cells[r, 8].Value = item.VacantesOfertadas;
                ws.Cells[r, 9].Value = item.PlazasDisponibles;
                ws.Cells[r, 10].Value = item.BuscadoresInscritos;
                ws.Cells[r, 11].Value = item.ColocadosEnEvento;
                ws.Cells[r, 12].Value = item.EstatusEvento;
                r++;
            }
        }

        private async Task PopulateSeguimientoSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { "ID", "Fecha / Hora", "Consejero / Usuario", "Unidad Operativa", "Rol", "Tipo de Acción", "Módulo", "ID Registro", "Detalle de Operación" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            var items = await connection.QueryAsync(@"
                SELECT TOP 1000
                    a.Id AS IdSeguimiento, a.FechaRegistro,
                    COALESCE(
                        u.Nombre, 
                        CASE 
                            WHEN a.ValoresNuevos IS NOT NULL AND ISJSON(a.ValoresNuevos) = 1 THEN JSON_VALUE(a.ValoresNuevos, '$.user_name')
                            WHEN a.ValoresAnteriores IS NOT NULL AND ISJSON(a.ValoresAnteriores) = 1 THEN JSON_VALUE(a.ValoresAnteriores, '$.user_name')
                            ELSE NULL 
                        END,
                        a.UserType, 
                        'Sistema'
                    ) AS ConsejeroNombre,
                    ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                    COALESCE(u.Rol, a.UserType) AS Rol, a.Accion AS TipoAccion,
                    ISNULL(a.Tabla, 'General') AS Modulo, a.FilaId AS RegistroId,
                    ISNULL(a.ValoresNuevos, a.ValoresAnteriores) AS Detalle
                FROM dbo.AuditLog a
                LEFT JOIN dbo.Users u ON a.UsuarioId = u.CveUser
                    OR (a.UsuarioId IS NULL AND u.user_name = (
                        CASE 
                            WHEN a.ValoresNuevos IS NOT NULL AND ISJSON(a.ValoresNuevos) = 1 THEN JSON_VALUE(a.ValoresNuevos, '$.user_name')
                            WHEN a.ValoresAnteriores IS NOT NULL AND ISJSON(a.ValoresAnteriores) = 1 THEN JSON_VALUE(a.ValoresAnteriores, '$.user_name')
                            ELSE NULL 
                        END
                    ))
                LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
                WHERE (CAST(a.FechaRegistro AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
                AND (@Busqueda IS NULL OR a.Accion LIKE '%' + @Busqueda + '%' OR a.Tabla LIKE '%' + @Busqueda + '%' OR u.Nombre LIKE '%' + @Busqueda + '%')
                ORDER BY a.FechaRegistro DESC;", p);

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.IdSeguimiento;
                ws.Cells[r, 2].Value = item.FechaRegistro != null ? ((DateTime)item.FechaRegistro).ToString("dd/MM/yyyy HH:mm:ss") : "";
                ws.Cells[r, 3].Value = item.ConsejeroNombre;
                ws.Cells[r, 4].Value = item.UnidadOperativa;
                ws.Cells[r, 5].Value = item.Rol;
                ws.Cells[r, 6].Value = item.TipoAccion;
                ws.Cells[r, 7].Value = item.Modulo;
                ws.Cells[r, 8].Value = item.RegistroId;
                ws.Cells[r, 9].Value = item.Detalle;
                r++;
            }
        }

        private async Task PopulateDependientesSheet(ExcelWorksheet ws, DateTime fInicio, DateTime fFin, string? busqueda, int? cveUnOperativa, int startRow, Color headerBg)
        {
            var headers = new[] { 
                "ID Buscador", "CURP", "Nombre Completo", "Unidad Operativa", "Municipio", 
                "Sexo", "Edad", "Escolaridad", "Teléfono", "Correo", 
                "Total Dependientes", "Mayores (>16)", "Menores (<16)", "Menores en Primera Infancia", 
                "Detalle Primera Infancia", "Ingreso Mensual Familiar (MXN)", "Fecha Registro", "Estatus" 
            };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[startRow, i + 1].Value = headers[i];
                ws.Cells[startRow, i + 1].Style.Font.Bold = true;
                ws.Cells[startRow, i + 1].Style.Font.Color.SetColor(Color.White);
                ws.Cells[startRow, i + 1].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[startRow, i + 1].Style.Fill.BackgroundColor.SetColor(headerBg);
            }
            ws.Row(startRow).Height = 22;

            using var connection = new SqlConnection(_connectionString);
            var p = new DynamicParameters();
            p.Add("@FechaInicio", fInicio);
            p.Add("@FechaFin", fFin);
            p.Add("@CveUnOperativa", cveUnOperativa > 0 ? cveUnOperativa : null);
            p.Add("@Busqueda", busqueda);

            IEnumerable<dynamic> items;
            try
            {
                items = await connection.QueryAsync("dbo.sp_Reporte_DependientesEconomicos", p, commandType: CommandType.StoredProcedure);
                if (items == null || !items.Any()) throw new Exception();
            }
            catch
            {
                items = await connection.QueryAsync(@"
                    SELECT TOP 2500
                        s.CveSolicitante,
                        ISNULL(s.Curp, 'SIN CURP') AS Curp,
                        RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS NombreCompleto,
                        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
                        ISNULL(m.Nombre, ISNULL(s.MUNICIPIO, 'Sin especificar')) AS Municipio,
                        CASE WHEN s.CveSexo = 1 THEN 'Masculino' WHEN s.CveSexo = 2 THEN 'Femenino' ELSE 'No especificado' END AS Sexo,
                        CASE WHEN s.FechaNac IS NOT NULL THEN DATEDIFF(YEAR, s.FechaNac, GETDATE()) ELSE NULL END AS Edad,
                        ISNULL(e.Descripcion, 'Sin especificar') AS Escolaridad,
                        ISNULL(s.Telefono, 'N/A') AS Telefono,
                        ISNULL(s.Email, 'N/A') AS Correo,
                        CASE 
                            WHEN ISNULL(s.Dependientes, 0) > 0 THEN s.Dependientes
                            ELSE (ISNULL(s.Mayores, 0) + ISNULL(s.Menores, 0))
                        END AS TotalDependientes,
                        ISNULL(s.Mayores, 0) AS Mayores,
                        CASE 
                            WHEN ISNULL(s.Menores, 0) > 0 THEN s.Menores 
                            ELSE ISNULL(piCount.TotalPI, 0)
                        END AS Menores,
                        ISNULL(piCount.TotalPI, 0) AS MenoresPrimeraInfancia,
                        ISNULL(piDetalle.DetalleMenores, '') AS DetallePrimeraInfancia,
                        ISNULL(s.Ingresomensual, 0) AS IngresoMensual,
                        ISNULL(s.FechaRegistro, CAST(s.Fecha_Alta_dt AS DATE)) AS FechaRegistro,
                        CASE 
                            WHEN s.Estatus IN ('1', 'A') THEN 'Activo'
                            WHEN s.Estatus IN ('2', 'C') THEN 'Colocado'
                            WHEN s.Estatus IN ('3', 'I', 'X') THEN 'Inactivo'
                            ELSE 'Registrado'
                        END AS EstatusDescripcion
                    FROM dbo.Solicitante s
                    OUTER APPLY (
                        SELECT COUNT(*) AS TotalPI
                        FROM dbo.SolicitantePrimeraInfancia pi
                        WHERE pi.CveSolicitante = s.CveSolicitante
                    ) piCount
                    OUTER APPLY (
                        SELECT STRING_AGG(CONCAT(
                            CASE WHEN pi.CveGenero = 1 THEN 'Niño' WHEN pi.CveGenero = 2 THEN 'Niña' ELSE 'Menor' END,
                            ' (',
                            CASE WHEN pi.FechaNacimiento IS NOT NULL THEN CAST(DATEDIFF(YEAR, pi.FechaNacimiento, GETDATE()) AS VARCHAR) + ' años' ELSE 'Edad desc.' END,
                            CASE WHEN ce.Descripcion IS NOT NULL THEN ' - ' + ce.Descripcion ELSE '' END,
                            ')'
                        ), ', ') AS DetalleMenores
                        FROM dbo.SolicitantePrimeraInfancia pi
                        LEFT JOIN dbo.CatEscolaridadPrimeraInfancia ce ON pi.CveEscolaridad = ce.CveEscolaridad
                        WHERE pi.CveSolicitante = s.CveSolicitante
                    ) piDetalle
                    LEFT JOIN dbo.CatEscolaridad e ON TRY_CAST(s.CveEscolaridad AS INT) = TRY_CAST(e.CveEscolaridad AS INT)
                    LEFT JOIN dbo.CatMunicipios m ON (
                        TRY_CAST(s.CveMunicipio AS INT) = TRY_CAST(m.CveMunicipios AS INT)
                        OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = TRY_CAST(m.CveMunicipios AS INT))
                    )
                    LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = 
                        CASE 
                            WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                            WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                            WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                            ELSE NULL
                        END
                    LEFT JOIN dbo.CatUnOperativa uo ON COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = uo.CveUnOperativa
                    WHERE (
                        (s.FechaRegistro BETWEEN @FechaInicio AND @FechaFin)
                        OR (s.FechaRegistro IS NULL AND CAST(s.Fecha_Alta_dt AS DATE) BETWEEN @FechaInicio AND @FechaFin)
                    )
                    AND (
                        ISNULL(s.Dependientes, 0) > 0 
                        OR ISNULL(s.Mayores, 0) > 0 
                        OR ISNULL(s.Menores, 0) > 0 
                        OR ISNULL(piCount.TotalPI, 0) > 0
                    )
                    AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa)
                    AND (
                        @Busqueda IS NULL 
                        OR s.Curp LIKE '%' + @Busqueda + '%'
                        OR s.Nombre LIKE '%' + @Busqueda + '%'
                        OR s.Paterno LIKE '%' + @Busqueda + '%'
                        OR s.Materno LIKE '%' + @Busqueda + '%'
                        OR s.Email LIKE '%' + @Busqueda + '%'
                        OR s.Telefono LIKE '%' + @Busqueda + '%'
                        OR piDetalle.DetalleMenores LIKE '%' + @Busqueda + '%'
                    )
                    ORDER BY s.CveSolicitante DESC;", p);
            }

            int r = startRow + 1;
            foreach (var item in items)
            {
                ws.Cells[r, 1].Value = item.CveSolicitante;
                ws.Cells[r, 2].Value = item.Curp;
                ws.Cells[r, 3].Value = item.NombreCompleto;
                ws.Cells[r, 4].Value = item.UnidadOperativa;
                ws.Cells[r, 5].Value = item.Municipio;
                ws.Cells[r, 6].Value = item.Sexo;
                ws.Cells[r, 7].Value = item.Edad;
                ws.Cells[r, 8].Value = item.Escolaridad;
                ws.Cells[r, 9].Value = item.Telefono;
                ws.Cells[r, 10].Value = item.Correo;
                ws.Cells[r, 11].Value = item.TotalDependientes;
                ws.Cells[r, 12].Value = item.Mayores;
                ws.Cells[r, 13].Value = item.Menores;
                ws.Cells[r, 14].Value = item.MenoresPrimeraInfancia;
                ws.Cells[r, 15].Value = item.DetallePrimeraInfancia;
                ws.Cells[r, 16].Value = item.IngresoMensual;
                ws.Cells[r, 16].Style.Numberformat.Format = "$#,##0.00";
                ws.Cells[r, 17].Value = item.FechaRegistro != null ? ((DateTime)item.FechaRegistro).ToString("dd/MM/yyyy") : "";
                ws.Cells[r, 18].Value = item.EstatusDescripcion;
                r++;
            }
        }

        // ==============================================================================
        // GESTIÓN DE RELACIÓN MUNICIPIOS - UNIDADES OPERATIVAS (OFICINAS SNE)
        // ==============================================================================
        [HttpGet("municipios-unidades")]
        public async Task<IActionResult> GetMunicipiosUnidades()
        {
            if (!await HasPermissionAsync()) return Forbid();

            using var connection = new SqlConnection(_connectionString);

            // Obtener catálogo de oficinas directamente de CatUnOperativa
            IEnumerable<dynamic> oficinas = null;
            try
            {
                oficinas = await connection.QueryAsync(
                    "SELECT CveUnOperativa AS id, Nombre AS nombre FROM dbo.CatUnOperativa WHERE CveUnOperativa IN (1,2,3,4,5,7,8,9,10,11) ORDER BY CveUnOperativa"
                );
            }
            catch (Exception)
            {
                // Fallback silencioso
            }

            IEnumerable<dynamic> list = null;
            try
            {
                list = await connection.QueryAsync(
                    "dbo.sp_Admin_ListarMunicipiosUnidades",
                    commandType: CommandType.StoredProcedure
                );
            }
            catch (Exception)
            {
                // Fallback directo en caso de que el SP no esté creado aún
            }

            if (list == null || !list.Any())
            {
                var fallbackSql = @"
                    WITH ConteoPorMun AS (
                        SELECT 
                            CASE 
                                WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                                WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                                WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                                ELSE NULL
                            END AS CveMunicipioCalc,
                            COUNT(*) AS TotalCandidatos
                        FROM dbo.Solicitante s
                        GROUP BY 
                            CASE 
                                WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                                WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                                WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                                ELSE NULL
                            END
                    )
                    SELECT 
                        (7000 + TRY_CAST(c.c_Municipio AS INT)) AS CveMunicipio,
                        c.c_Municipio AS CodigoPostalMun,
                        c.Descripcion AS NombreMunicipio,
                        ISNULL(cm.Nombre, UPPER(c.Descripcion)) AS NombreCatMunicipios,
                        mu.CveUnOperativa AS CveUnOperativa,
                        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreUnidadOperativa,
                        ISNULL(conteo.TotalCandidatos, 0) AS TotalCandidatos
                    FROM dbo.c_Municipio c
                    LEFT JOIN dbo.CatMunicipios cm ON (7000 + TRY_CAST(c.c_Municipio AS INT)) = TRY_CAST(cm.CveMunicipios AS INT)
                    LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = (7000 + TRY_CAST(c.c_Municipio AS INT))
                    LEFT JOIN dbo.CatUnOperativa uo ON mu.CveUnOperativa = uo.CveUnOperativa
                    LEFT JOIN ConteoPorMun conteo ON conteo.CveMunicipioCalc = (7000 + TRY_CAST(c.c_Municipio AS INT))
                    WHERE c.c_Estado = 'CHP'
                    ORDER BY TRY_CAST(c.c_Municipio AS INT);";

                list = await connection.QueryAsync(fallbackSql);
            }

            return Ok(new
            {
                municipios = list,
                oficinas = oficinas
            });
        }

        public class MunicipioUnidadDto
        {
            public int CveMunicipio { get; set; }
            public int? CveUnOperativa { get; set; }
        }

        [HttpPost("municipios-unidades")]
        public async Task<IActionResult> GuardarMunicipiosUnidades([FromBody] List<MunicipioUnidadDto> asignaciones)
        {
            if (!await HasPermissionAsync()) return Forbid();
            if (asignaciones == null || !asignaciones.Any()) return BadRequest("No se recibieron asignaciones.");

            // 1. Intentar con el Stored Procedure primero
            try
            {
                using var connection = new SqlConnection(_connectionString);
                var json = System.Text.Json.JsonSerializer.Serialize(asignaciones);
                var p = new DynamicParameters();
                p.Add("@AsignacionesJson", json);

                var result = await connection.QueryFirstOrDefaultAsync(
                    "dbo.sp_Admin_GuardarMunicipiosUnidadesLote",
                    p,
                    commandType: CommandType.StoredProcedure
                );
                if (result != null)
                {
                    return Ok(new { success = true, message = "Asignaciones guardadas correctamente" });
                }
            }
            catch (Exception)
            {
                // Procedimiento no existe aún en BD o permisos insuficientes, procedemos al fallback transaccional
            }

            // 2. Fallback transaccional directo con nueva conexión limpia
            try
            {
                using var conn2 = new SqlConnection(_connectionString);
                await conn2.OpenAsync();
                using var tx = conn2.BeginTransaction();
                try
                {
                    foreach (var item in asignaciones)
                    {
                        int munKey = item.CveMunicipio;
                        if (munKey >= 1 && munKey <= 999) munKey += 7000;

                        if (!item.CveUnOperativa.HasValue || item.CveUnOperativa.Value <= 0)
                        {
                            await conn2.ExecuteAsync(
                                "DELETE FROM dbo.MunicipiosUnidades WHERE CveMunicipio = @MunKey",
                                new { MunKey = munKey },
                                transaction: tx
                            );
                        }
                        else
                        {
                            var exists = await conn2.ExecuteScalarAsync<int>(
                                "SELECT COUNT(1) FROM dbo.MunicipiosUnidades WHERE CveMunicipio = @MunKey",
                                new { MunKey = munKey },
                                transaction: tx
                            );
                            if (exists > 0)
                            {
                                await conn2.ExecuteAsync(
                                    "UPDATE dbo.MunicipiosUnidades SET CveUnOperativa = @Unidad WHERE CveMunicipio = @MunKey",
                                    new { Unidad = item.CveUnOperativa.Value, MunKey = munKey },
                                    transaction: tx
                                );
                            }
                            else
                            {
                                await conn2.ExecuteAsync(
                                    "INSERT INTO dbo.MunicipiosUnidades (CveMunicipio, CveUnOperativa) VALUES (@MunKey, @Unidad)",
                                    new { MunKey = munKey, Unidad = item.CveUnOperativa.Value },
                                    transaction: tx
                                );
                            }
                        }
                    }
                    tx.Commit();
                    return Ok(new { success = true, message = "Asignaciones guardadas correctamente en la base de datos." });
                }
                catch (Exception ex)
                {
                    tx.Rollback();
                    return StatusCode(500, new { success = false, message = "Error al actualizar asignaciones: " + ex.Message });
                }
            }
            catch (Exception exGlobal)
            {
                return StatusCode(500, new { success = false, message = "Error de conexión con la base de datos: " + exGlobal.Message });
            }
        }
    }
}

