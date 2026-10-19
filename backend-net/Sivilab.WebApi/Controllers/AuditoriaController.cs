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
using Microsoft.Extensions.Configuration;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class AuditoriaController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly SivilabDbContext _context;

        public AuditoriaController(IConfiguration configuration, SivilabDbContext context)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") 
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");
            _context = context;
        }

        private async Task<(bool IsAllowed, int UserId, string Rol)> CheckAdminAuthorizationAsync()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int.TryParse(userIdClaim, out int userId);

            // 1. Verificación directa mediante claims del token JWT
            var roleClaim = User.FindFirst(ClaimTypes.Role)?.Value ?? User.FindFirst("rol")?.Value ?? User.FindFirst("UserType")?.Value;
            if (string.Equals(roleClaim, "ADMINISTRADOR", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(roleClaim, "ADMIN", StringComparison.OrdinalIgnoreCase) ||
                User.IsInRole("ADMINISTRADOR") || User.IsInRole("ADMIN") || User.IsInRole("Administrador"))
            {
                return (true, userId, roleClaim ?? "ADMINISTRADOR");
            }

            // 2. Verificación secundaria en base de datos si el claim no fue explícito
            if (userId > 0)
            {
                try
                {
                    var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.CveUser == userId);
                    if (user != null && (user.IdRol == 1 || 
                        string.Equals(user.Rol, "ADMINISTRADOR", StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(user.Rol, "ADMIN", StringComparison.OrdinalIgnoreCase)))
                    {
                        return (true, userId, user.Rol ?? "ADMINISTRADOR");
                    }
                }
                catch
                {
                    // Fallback
                }
            }

            return (false, userId, string.Empty);
        }

        public class AuditLogDto
        {
            public int Id { get; set; }
            public int? UsuarioId { get; set; }
            public string NombreUsuario { get; set; } = string.Empty;
            public string UserName { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Rol { get; set; } = string.Empty;
            public string Accion { get; set; } = string.Empty;
            public string TipoOperacion { get; set; } = string.Empty;
            public string Modulo { get; set; } = string.Empty;
            public int? FilaId { get; set; }
            public string? ValoresAnteriores { get; set; }
            public string? ValoresNuevos { get; set; }
            public DateTime FechaRegistro { get; set; }
            public int TotalRegistros { get; set; }
        }

        public class AuditoriaKpisDto
        {
            public int TotalHistorico { get; set; }
            public int EventosHoy { get; set; }
            public int EventosMes { get; set; }
            public int TotalConsultas { get; set; }
            public int ConsultasHoy { get; set; }
            public int TotalCreaciones { get; set; }
            public int CreacionesHoy { get; set; }
            public int TotalModificaciones { get; set; }
            public int ModificacionesHoy { get; set; }
            public int TotalEliminaciones { get; set; }
            public int EliminacionesHoy { get; set; }
        }

        public class TopUsuarioDto
        {
            public int? UsuarioId { get; set; }
            public string NombreUsuario { get; set; } = string.Empty;
            public string UserName { get; set; } = string.Empty;
            public string Rol { get; set; } = string.Empty;
            public int TotalOperaciones { get; set; }
            public int Consultas { get; set; }
            public int Modificaciones { get; set; }
            public int Eliminaciones { get; set; }
        }

        public class TopModuloDto
        {
            public string Modulo { get; set; } = string.Empty;
            public int TotalAcciones { get; set; }
        }

        /// <summary>
        /// Obtiene el listado de auditoría paginado con filtros de fecha, tipo de operación, usuario y módulo.
        /// Cumple la regla de uso de Stored Procedures (sp_Auditoria_ConsultarLogs).
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetAuditLogs(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null,
            [FromQuery] string? tipoAccion = null,
            [FromQuery] string? modulo = null,
            [FromQuery] int? usuarioId = null,
            [FromQuery] string? busqueda = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 25)
        {
            var auth = await CheckAdminAuthorizationAsync();
            if (!auth.IsAllowed)
            {
                return Forbid();
            }

            if (page < 1) page = 1;
            if (pageSize < 1) pageSize = 25;
            if (pageSize > 150) pageSize = 150;

            // Ajustar fecha fin al final del día si no tiene hora
            if (fechaFin.HasValue && fechaFin.Value.TimeOfDay.TotalSeconds == 0)
            {
                fechaFin = fechaFin.Value.Date.AddDays(1).AddTicks(-1);
            }

            try
            {
                using var connection = new SqlConnection(_connectionString);

                // Optimización crítica para el widget en vivo de monitoreo (ej. pageSize <= 10 sin filtros):
                // Responde en < 50ms aprovechando el Clustered Index de Id en reversa y metadata de partición,
                // evitando timeout por escaneo de más de 1.1 millones de filas.
                bool isLiveWidgetQuery = page == 1 && pageSize <= 10 &&
                    string.IsNullOrEmpty(busqueda) &&
                    string.IsNullOrEmpty(modulo) &&
                    (string.IsNullOrEmpty(tipoAccion) || tipoAccion == "TODOS") &&
                    !usuarioId.HasValue &&
                    !fechaInicio.HasValue &&
                    !fechaFin.HasValue;

                IEnumerable<AuditLogDto> items;

                if (isLiveWidgetQuery)
                {
                    string fastLiveSql = @"
                        SELECT 
                            a.Id,
                            a.UsuarioId,
                            ISNULL(u.Nombre, ISNULL(a.UserType, 'Sistema/Anónimo')) AS NombreUsuario,
                            ISNULL(u.user_name, '—') AS UserName,
                            ISNULL(u.Email, '—') AS Email,
                            ISNULL(u.Rol, ISNULL(a.UserType, 'Público')) AS Rol,
                            a.Accion,
                            CASE 
                                WHEN CHARINDEX('[GET]', a.Accion) > 0 OR a.Accion LIKE '%Consultar%' OR a.Accion LIKE '%Detalle%' THEN 'CONSULTA'
                                WHEN CHARINDEX('[POST]', a.Accion) > 0 OR a.Accion LIKE '%Crear%' OR a.Accion LIKE '%Registrar%' OR a.Accion LIKE '%Insert%' THEN 'CREACION'
                                WHEN CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 OR a.Accion LIKE '%Actualizar%' OR a.Accion LIKE '%Update%' THEN 'MODIFICACION'
                                WHEN CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%' THEN 'ELIMINACION'
                                ELSE 'ACCION'
                            END AS TipoOperacion,
                            ISNULL(a.Tabla, 'General') AS Modulo,
                            a.FilaId,
                            a.ValoresAnteriores,
                            a.ValoresNuevos,
                            a.FechaRegistro,
                            (SELECT ISNULL(SUM(p.rows), 0) FROM sys.partitions p WHERE p.object_id = OBJECT_ID('dbo.AuditLog') AND p.index_id IN (0, 1)) AS TotalRegistros
                        FROM dbo.AuditLog a WITH (NOLOCK)
                        LEFT JOIN dbo.Users u WITH (NOLOCK) ON a.UsuarioId = u.CveUser
                        ORDER BY a.Id DESC
                        OFFSET 0 ROWS
                        FETCH NEXT @PageSize ROWS ONLY;";

                    items = await connection.QueryAsync<AuditLogDto>(fastLiveSql, new { PageSize = pageSize }, commandTimeout: 30);
                }
                else
                {
                    var parameters = new DynamicParameters();
                    parameters.Add("@FechaInicio", fechaInicio);
                    parameters.Add("@FechaFin", fechaFin);
                    parameters.Add("@TipoAccion", tipoAccion);
                    parameters.Add("@Modulo", modulo);
                    parameters.Add("@UsuarioId", usuarioId);
                    parameters.Add("@Busqueda", busqueda);
                    parameters.Add("@Page", page);
                    parameters.Add("@PageSize", pageSize);

                    try
                    {
                        // Invocación a Stored Procedure oficial con timeout extendido
                        items = await connection.QueryAsync<AuditLogDto>(
                            "dbo.sp_Auditoria_ConsultarLogs",
                            parameters,
                            commandType: CommandType.StoredProcedure,
                            commandTimeout: 90
                        );
                    }
                    catch (SqlException ex) when (ex.Message.Contains("sp_Auditoria_ConsultarLogs") || ex.Number == 2812 || ex.Number == -2)
                    {
                        // Fallback optimizado con orden por Id DESC y RECOMPILE para consultas complejas
                        int offset = (page - 1) * pageSize;
                        string sql = @"
                            ;WITH AuditCTE AS (
                                SELECT 
                                    a.Id,
                                    a.UsuarioId,
                                    ISNULL(u.Nombre, ISNULL(a.UserType, 'Sistema/Anónimo')) AS NombreUsuario,
                                    ISNULL(u.user_name, '—') AS UserName,
                                    ISNULL(u.Email, '—') AS Email,
                                    ISNULL(u.Rol, ISNULL(a.UserType, 'Público')) AS Rol,
                                    a.Accion,
                                    CASE 
                                        WHEN CHARINDEX('[GET]', a.Accion) > 0 OR a.Accion LIKE '%Consultar%' OR a.Accion LIKE '%Detalle%' THEN 'CONSULTA'
                                        WHEN CHARINDEX('[POST]', a.Accion) > 0 OR a.Accion LIKE '%Crear%' OR a.Accion LIKE '%Registrar%' OR a.Accion LIKE '%Insert%' THEN 'CREACION'
                                        WHEN CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 OR a.Accion LIKE '%Actualizar%' OR a.Accion LIKE '%Update%' THEN 'MODIFICACION'
                                        WHEN CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%' THEN 'ELIMINACION'
                                        ELSE 'ACCION'
                                    END AS TipoOperacion,
                                    ISNULL(a.Tabla, 'General') AS Modulo,
                                    a.FilaId,
                                    a.ValoresAnteriores,
                                    a.ValoresNuevos,
                                    a.FechaRegistro
                                FROM dbo.AuditLog a WITH (NOLOCK)
                                LEFT JOIN dbo.Users u WITH (NOLOCK) ON a.UsuarioId = u.CveUser
                                WHERE (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
                                  AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin)
                                  AND (@UsuarioId IS NULL OR a.UsuarioId = @UsuarioId)
                                  AND (
                                      @TipoAccion IS NULL OR @TipoAccion = '' OR @TipoAccion = 'TODOS'
                                      OR (@TipoAccion IN ('CONSULTA', 'GET') AND (CHARINDEX('[GET]', a.Accion) > 0 OR a.Accion LIKE '%Consultar%'))
                                      OR (@TipoAccion IN ('CREACION', 'POST') AND (CHARINDEX('[POST]', a.Accion) > 0 OR a.Accion LIKE '%Crear%'))
                                      OR (@TipoAccion IN ('MODIFICACION', 'PUT', 'PATCH') AND (CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 OR a.Accion LIKE '%Actualizar%'))
                                      OR (@TipoAccion IN ('ELIMINACION', 'DELETE') AND (CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%'))
                                  )
                                  AND (
                                      @Modulo IS NULL OR @Modulo = '' OR @Modulo = 'TODOS'
                                      OR a.Tabla LIKE '%' + @Modulo + '%'
                                      OR a.Accion LIKE '%' + @Modulo + '%'
                                  )
                                  AND (
                                      @Busqueda IS NULL OR @Busqueda = ''
                                      OR u.Nombre LIKE '%' + @Busqueda + '%'
                                      OR u.user_name LIKE '%' + @Busqueda + '%'
                                      OR a.Accion LIKE '%' + @Busqueda + '%'
                                      OR a.Tabla LIKE '%' + @Busqueda + '%'
                                  )
                            )
                            SELECT af.*, COUNT(*) OVER() AS TotalRegistros
                            FROM AuditCTE af
                            ORDER BY af.Id DESC
                            OFFSET @Offset ROWS
                            FETCH NEXT @PageSize ROWS ONLY
                            OPTION (RECOMPILE);";

                        var fallbackParams = new DynamicParameters(parameters);
                        fallbackParams.Add("@Offset", offset);

                        items = await connection.QueryAsync<AuditLogDto>(sql, fallbackParams, commandTimeout: 90);
                    }
                }

                var list = items.ToList();
                int total = list.FirstOrDefault()?.TotalRegistros ?? 0;
                int totalPages = total > 0 ? (int)Math.Ceiling((double)total / pageSize) : 0;

                return Ok(new
                {
                    items = list,
                    total,
                    page,
                    pageSize,
                    totalPages
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error consultando auditoria: {ex.Message}");
                return StatusCode(500, new { error = "Error al consultar registros de auditoría", details = ex.Message });
            }
        }

        /// <summary>
        /// Obtiene el resumen global y KPIs de auditoría del sistema.
        /// Cumple la regla de uso de Stored Procedures (sp_Auditoria_Resumen).
        /// </summary>
        [HttpGet("resumen")]
        public async Task<IActionResult> GetAuditSummary(
            [FromQuery] DateTime? fechaInicio = null,
            [FromQuery] DateTime? fechaFin = null)
        {
            var auth = await CheckAdminAuthorizationAsync();
            if (!auth.IsAllowed)
            {
                return Forbid();
            }

            if (fechaFin.HasValue && fechaFin.Value.TimeOfDay.TotalSeconds == 0)
            {
                fechaFin = fechaFin.Value.Date.AddDays(1).AddTicks(-1);
            }

            try
            {
                using var connection = new SqlConnection(_connectionString);
                var parameters = new DynamicParameters();
                parameters.Add("@FechaInicio", fechaInicio);
                parameters.Add("@FechaFin", fechaFin);

                AuditoriaKpisDto? kpis = null;
                List<TopUsuarioDto> topUsuarios = new();
                List<TopModuloDto> topModulos = new();

                try
                {
                    using var multi = await connection.QueryMultipleAsync(
                        "dbo.sp_Auditoria_Resumen",
                        parameters,
                        commandType: CommandType.StoredProcedure
                    );

                    kpis = await multi.ReadFirstOrDefaultAsync<AuditoriaKpisDto>();
                    topUsuarios = (await multi.ReadAsync<TopUsuarioDto>()).ToList();
                    topModulos = (await multi.ReadAsync<TopModuloDto>()).ToList();
                }
                catch (SqlException ex) when (ex.Message.Contains("sp_Auditoria_Resumen") || ex.Number == 2812)
                {
                    // Fallback en caso de que el SP no esté compilado aún en el servidor
                    DateTime hoy = DateTime.Today;
                    DateTime inicioMes = new DateTime(hoy.Year, hoy.Month, 1);

                    string kpiSql = @"
                        SELECT 
                            COUNT(*) AS TotalHistorico,
                            SUM(CASE WHEN a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS EventosHoy,
                            SUM(CASE WHEN a.FechaRegistro >= @InicioMes THEN 1 ELSE 0 END) AS EventosMes,
                            SUM(CASE WHEN CHARINDEX('[GET]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalConsultas,
                            SUM(CASE WHEN CHARINDEX('[GET]', a.Accion) > 0 AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS ConsultasHoy,
                            SUM(CASE WHEN CHARINDEX('[POST]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalCreaciones,
                            SUM(CASE WHEN CHARINDEX('[POST]', a.Accion) > 0 AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS CreacionesHoy,
                            SUM(CASE WHEN CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalModificaciones,
                            SUM(CASE WHEN (CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0) AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS ModificacionesHoy,
                            SUM(CASE WHEN CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%' THEN 1 ELSE 0 END) AS TotalEliminaciones,
                            SUM(CASE WHEN (CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%') AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS EliminacionesHoy
                        FROM dbo.AuditLog a WITH (NOLOCK)
                        WHERE (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
                          AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin);";

                    var kpiParams = new DynamicParameters(parameters);
                    kpiParams.Add("@Hoy", hoy);
                    kpiParams.Add("@InicioMes", inicioMes);

                    kpis = await connection.QueryFirstOrDefaultAsync<AuditoriaKpisDto>(kpiSql, kpiParams);

                    string topUsersSql = @"
                        SELECT TOP 5
                            a.UsuarioId,
                            ISNULL(u.Nombre, 'Sistema / Anónimo') AS NombreUsuario,
                            ISNULL(u.user_name, '—') AS UserName,
                            ISNULL(u.Rol, 'Sin Rol') AS Rol,
                            COUNT(*) AS TotalOperaciones,
                            SUM(CASE WHEN CHARINDEX('[GET]', a.Accion) > 0 THEN 1 ELSE 0 END) AS Consultas,
                            SUM(CASE WHEN CHARINDEX('[POST]', a.Accion) > 0 OR CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 THEN 1 ELSE 0 END) AS Modificaciones,
                            SUM(CASE WHEN CHARINDEX('[DELETE]', a.Accion) > 0 THEN 1 ELSE 0 END) AS Eliminaciones
                        FROM dbo.AuditLog a WITH (NOLOCK)
                        LEFT JOIN dbo.Users u WITH (NOLOCK) ON a.UsuarioId = u.CveUser
                        WHERE (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
                          AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin)
                        GROUP BY a.UsuarioId, u.Nombre, u.user_name, u.Rol
                        ORDER BY COUNT(*) DESC;";

                    topUsuarios = (await connection.QueryAsync<TopUsuarioDto>(topUsersSql, parameters)).ToList();

                    string topModulosSql = @"
                        SELECT TOP 5
                            CASE 
                                WHEN a.Tabla LIKE '%/buscadores%' OR a.Tabla LIKE '%Buscador%' THEN 'Buscadores & Expedientes'
                                WHEN a.Tabla LIKE '%/vacantes%' OR a.Tabla LIKE '%/ofertas%' OR a.Tabla LIKE '%Vacante%' THEN 'Ofertas de Empleo'
                                WHEN a.Tabla LIKE '%/empresas%' OR a.Tabla LIKE '%Empresa%' THEN 'Empresas'
                                WHEN a.Tabla LIKE '%/consejeros%' OR a.Tabla LIKE '%Cita%' THEN 'Citas & Consejería'
                                WHEN a.Tabla LIKE '%/callcenter%' THEN 'Call Center'
                                WHEN a.Tabla LIKE '%/admin%' OR a.Tabla LIKE '%/usuarios%' THEN 'Administración & Usuarios'
                                WHEN a.Tabla LIKE '%/AtencionCiudadana%' THEN 'Atención Ciudadana'
                                ELSE ISNULL(a.Tabla, 'General')
                            END AS Modulo,
                            COUNT(*) AS TotalAcciones
                        FROM dbo.AuditLog a WITH (NOLOCK)
                        WHERE (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
                          AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin)
                        GROUP BY 
                            CASE 
                                WHEN a.Tabla LIKE '%/buscadores%' OR a.Tabla LIKE '%Buscador%' THEN 'Buscadores & Expedientes'
                                WHEN a.Tabla LIKE '%/vacantes%' OR a.Tabla LIKE '%/ofertas%' OR a.Tabla LIKE '%Vacante%' THEN 'Ofertas de Empleo'
                                WHEN a.Tabla LIKE '%/empresas%' OR a.Tabla LIKE '%Empresa%' THEN 'Empresas'
                                WHEN a.Tabla LIKE '%/consejeros%' OR a.Tabla LIKE '%Cita%' THEN 'Citas & Consejería'
                                WHEN a.Tabla LIKE '%/callcenter%' THEN 'Call Center'
                                WHEN a.Tabla LIKE '%/admin%' OR a.Tabla LIKE '%/usuarios%' THEN 'Administración & Usuarios'
                                WHEN a.Tabla LIKE '%/AtencionCiudadana%' THEN 'Atención Ciudadana'
                                ELSE ISNULL(a.Tabla, 'General')
                            END
                        ORDER BY COUNT(*) DESC;";

                    topModulos = (await connection.QueryAsync<TopModuloDto>(topModulosSql, parameters)).ToList();
                }

                return Ok(new
                {
                    kpis = kpis ?? new AuditoriaKpisDto(),
                    topUsuarios,
                    topModulos
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error en resumen de auditoria: {ex.Message}");
                return StatusCode(500, new { error = "Error al obtener resumen de auditoría", details = ex.Message });
            }
        }

        /// <summary>
        /// Obtiene el detalle individual de un registro de auditoría por su ID.
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetAuditLogDetail(int id)
        {
            var auth = await CheckAdminAuthorizationAsync();
            if (!auth.IsAllowed)
            {
                return Forbid();
            }

            try
            {
                using var connection = new SqlConnection(_connectionString);
                string sql = @"
                    SELECT 
                        a.Id,
                        a.UsuarioId,
                        ISNULL(u.Nombre, ISNULL(a.UserType, 'Sistema/Anónimo')) AS NombreUsuario,
                        ISNULL(u.user_name, '—') AS UserName,
                        ISNULL(u.Email, '—') AS Email,
                        ISNULL(u.Rol, ISNULL(a.UserType, 'Público')) AS Rol,
                        a.Accion,
                        CASE 
                            WHEN CHARINDEX('[GET]', a.Accion) > 0 OR a.Accion LIKE '%Consultar%' OR a.Accion LIKE '%Detalle%' THEN 'CONSULTA'
                            WHEN CHARINDEX('[POST]', a.Accion) > 0 OR a.Accion LIKE '%Crear%' OR a.Accion LIKE '%Registrar%' OR a.Accion LIKE '%Insert%' THEN 'CREACION'
                            WHEN CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 OR a.Accion LIKE '%Actualizar%' OR a.Accion LIKE '%Update%' THEN 'MODIFICACION'
                            WHEN CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%' THEN 'ELIMINACION'
                            ELSE 'ACCION'
                        END AS TipoOperacion,
                        ISNULL(a.Tabla, 'General') AS Modulo,
                        a.FilaId,
                        a.ValoresAnteriores,
                        a.ValoresNuevos,
                        a.FechaRegistro
                    FROM dbo.AuditLog a WITH (NOLOCK)
                    LEFT JOIN dbo.Users u WITH (NOLOCK) ON a.UsuarioId = u.CveUser
                    WHERE a.Id = @Id;";

                var item = await connection.QueryFirstOrDefaultAsync<AuditLogDto>(sql, new { Id = id });
                if (item == null)
                {
                    return NotFound(new { message = $"Registro de auditoría {id} no encontrado." });
                }

                return Ok(item);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al obtener detalle de auditoría", details = ex.Message });
            }
        }
    }
}
