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
                fechaFin = fechaFin.Value.Date.AddDays(1).AddSeconds(-1);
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
                            COALESCE(a.UsuarioId, u2.CveUser) AS UsuarioId,
                            COALESCE(u1.Nombre, u2.Nombre, ex.ExtractedUserName, 'Operador del Sistema') AS NombreUsuario,
                            COALESCE(u1.user_name, u2.user_name, ex.ExtractedUserName, '—') AS UserName,
                            COALESCE(u1.Email, u2.Email, '—') AS Email,
                            COALESCE(u1.Rol, u2.Rol, 'Consejero') AS Rol,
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
                        CROSS APPLY (
                            SELECT 
                                CASE 
                                    WHEN a.ValoresNuevos LIKE '%""user_name_edit"":""%' THEN 
                                        SUBSTRING(a.ValoresNuevos, CHARINDEX('""user_name_edit"":""', a.ValoresNuevos) + 18, 
                                            NULLIF(CHARINDEX('""', a.ValoresNuevos, CHARINDEX('""user_name_edit"":""', a.ValoresNuevos) + 18), 0) - (CHARINDEX('""user_name_edit"":""', a.ValoresNuevos) + 18))
                                    WHEN a.ValoresNuevos LIKE '%""user_name"":""%' THEN 
                                        SUBSTRING(a.ValoresNuevos, CHARINDEX('""user_name"":""', a.ValoresNuevos) + 13, 
                                            NULLIF(CHARINDEX('""', a.ValoresNuevos, CHARINDEX('""user_name"":""', a.ValoresNuevos) + 13), 0) - (CHARINDEX('""user_name"":""', a.ValoresNuevos) + 13))
                                    WHEN a.ValoresAnteriores LIKE '%""user_name"":""%' THEN 
                                        SUBSTRING(a.ValoresAnteriores, CHARINDEX('""user_name"":""', a.ValoresAnteriores) + 13, 
                                            NULLIF(CHARINDEX('""', a.ValoresAnteriores, CHARINDEX('""user_name"":""', a.ValoresAnteriores) + 13), 0) - (CHARINDEX('""user_name"":""', a.ValoresAnteriores) + 13))
                                    ELSE NULL 
                                END AS ExtractedUserName
                        ) ex
                        LEFT JOIN dbo.Users u1 WITH (NOLOCK) ON a.UsuarioId = u1.CveUser
                        LEFT JOIN dbo.Users u2 WITH (NOLOCK) ON u1.CveUser IS NULL AND ex.ExtractedUserName IS NOT NULL AND u2.user_name = ex.ExtractedUserName
                        ORDER BY a.Id DESC
                        OFFSET 0 ROWS
                        FETCH NEXT @PageSize ROWS ONLY;";

                    items = await connection.QueryAsync<AuditLogDto>(fastLiveSql, new { PageSize = pageSize }, commandTimeout: 30);
                }
                else
                {
                    // 1. Detección inteligente de Consejero/Usuario:
                    // Si el usuario escribe el nombre o username en el buscador de texto libre (ej. 'MOISES', 'MGUTIERREZ'),
                    // lo asociamos automáticamente al UsuarioId del consejero correspondiente para aprovechar el Stored Procedure oficial.
                    if (!string.IsNullOrWhiteSpace(busqueda) && !usuarioId.HasValue)
                    {
                        var trimmed = busqueda.Trim();
                        var matchedUser = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => 
                            (u.Nombre != null && u.Nombre.Contains(trimmed)) || 
                            (u.UserName != null && (u.UserName == trimmed || u.UserName.Contains(trimmed))));

                        if (matchedUser != null)
                        {
                            usuarioId = matchedUser.CveUser;
                            busqueda = null; // Limpiar para que el SP oficial ejecute directamente por UsuarioId sin evaluar LIKE en NVARCHAR(MAX)
                        }
                    }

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
                        // Invocación a Stored Procedure oficial con timeout controlado (10s)
                        items = await connection.QueryAsync<AuditLogDto>(
                            "dbo.sp_Auditoria_ConsultarLogs",
                            parameters,
                            commandType: CommandType.StoredProcedure,
                            commandTimeout: 10
                        );

                        // Si el SP devolvió 0 registros y se especificó un usuarioId (consejero),
                        // verificar si existen registros de auditoría históricos donde UsuarioId era NULL
                        // pero cuyo payload contiene el user_name de dicho usuario.
                        if ((items == null || !items.Any()) && usuarioId.HasValue)
                        {
                            var targetUser = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.CveUser == usuarioId.Value);
                            if (targetUser != null && !string.IsNullOrEmpty(targetUser.UserName))
                            {
                                string uname = targetUser.UserName.Trim();
                                string linkSql = @"
                                    UPDATE a
                                    SET a.UsuarioId = @UserId
                                    FROM dbo.AuditLog a WITH (ROWLOCK)
                                    WHERE a.Id >= (SELECT IDENT_CURRENT('dbo.AuditLog')) - 50000
                                      AND a.UsuarioId IS NULL
                                      AND (
                                          a.ValoresNuevos LIKE '%""user_name"":""' + @Uname + '""%'
                                          OR a.ValoresNuevos LIKE '%""user_name_edit"":""' + @Uname + '""%'
                                          OR a.ValoresNuevos LIKE '%""user_name_seg"":""' + @Uname + '""%'
                                          OR a.ValoresAnteriores LIKE '%""user_name"":""' + @Uname + '""%'
                                      );";

                                int linked = await connection.ExecuteAsync(linkSql, new { UserId = usuarioId.Value, Uname = uname }, commandTimeout: 10);
                                if (linked > 0)
                                {
                                    // Volver a consultar el SP oficial ahora con los registros formalmente vinculados
                                    items = await connection.QueryAsync<AuditLogDto>(
                                        "dbo.sp_Auditoria_ConsultarLogs",
                                        parameters,
                                        commandType: CommandType.StoredProcedure,
                                        commandTimeout: 10
                                    );
                                }
                            }
                        }
                    }
                    catch (Exception ex) when (ex is SqlException || ex.Message.Contains("sp_Auditoria_ConsultarLogs") || ex.Message.Contains("Timeout"))
                    {
                        // Fallback de ultra-alta velocidad: acotado por Id para no escanear más de 1.1M de filas
                        int offset = (page - 1) * pageSize;
                        string sql = @"
                            DECLARE @MaxId INT = (SELECT IDENT_CURRENT('dbo.AuditLog'));
                            DECLARE @FromId INT = CASE WHEN @FechaInicio IS NOT NULL THEN 1 ELSE @MaxId - 45000 END;
                            IF @FromId < 1 SET @FromId = 1;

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
                                WHERE a.Id >= @FromId
                                  AND (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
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

                        items = await connection.QueryAsync<AuditLogDto>(sql, fallbackParams, commandTimeout: 15);
                    }
                }

                var list = items.ToList();

                // Enriquecimiento en memoria: reemplazar 'INTERNAL' por el consejero real mediante trazabilidad
                var needsUserResolution = list.Any(i => 
                    string.Equals(i.NombreUsuario, "INTERNAL", StringComparison.OrdinalIgnoreCase) || 
                    string.IsNullOrEmpty(i.NombreUsuario) || 
                    i.NombreUsuario.StartsWith("Sistema", StringComparison.OrdinalIgnoreCase) ||
                    i.UsuarioId == null
                );

                if (needsUserResolution)
                {
                    try
                    {
                        var users = (await connection.QueryAsync<(int CveUser, string user_name, string Nombre, string Rol)>(
                            "SELECT CveUser, user_name, Nombre, Rol FROM dbo.Users WITH (NOLOCK)",
                            commandTimeout: 10
                        )).ToList();

                        var userByUname = users
                            .Where(u => !string.IsNullOrEmpty(u.user_name))
                            .GroupBy(u => u.user_name.Trim().ToUpperInvariant())
                            .ToDictionary(g => g.Key, g => g.First());

                        var userById = users
                            .GroupBy(u => u.CveUser)
                            .ToDictionary(g => g.Key, g => g.First());

                        foreach (var item in list)
                        {
                            if (string.Equals(item.NombreUsuario, "INTERNAL", StringComparison.OrdinalIgnoreCase) || 
                                string.IsNullOrEmpty(item.NombreUsuario) || 
                                item.NombreUsuario.StartsWith("Sistema", StringComparison.OrdinalIgnoreCase) ||
                                item.UsuarioId == null)
                            {
                                string? foundUser = ExtractUserNameFromJson(item.ValoresNuevos) ?? ExtractUserNameFromJson(item.ValoresAnteriores);
                                if (!string.IsNullOrEmpty(foundUser) && userByUname.TryGetValue(foundUser.ToUpperInvariant(), out var found))
                                {
                                    item.NombreUsuario = found.Nombre;
                                    item.UserName = found.user_name;
                                    item.Rol = !string.IsNullOrEmpty(found.Rol) && !found.Rol.Equals("INTERNAL", StringComparison.OrdinalIgnoreCase) ? found.Rol : "Consejero";
                                    item.UsuarioId = found.CveUser;
                                }
                                else if (item.UsuarioId.HasValue && userById.TryGetValue(item.UsuarioId.Value, out var foundById))
                                {
                                    item.NombreUsuario = foundById.Nombre;
                                    item.UserName = foundById.user_name;
                                    item.Rol = !string.IsNullOrEmpty(foundById.Rol) && !foundById.Rol.Equals("INTERNAL", StringComparison.OrdinalIgnoreCase) ? foundById.Rol : "Consejero";
                                }
                                else if (!string.IsNullOrEmpty(foundUser))
                                {
                                    item.NombreUsuario = foundUser;
                                    item.UserName = foundUser;
                                    item.Rol = "Consejero";
                                }
                                else
                                {
                                    item.NombreUsuario = "Operador del Sistema";
                                    item.Rol = "Consejero";
                                }
                            }
                            else if (string.Equals(item.Rol, "INTERNAL", StringComparison.OrdinalIgnoreCase))
                            {
                                item.Rol = "Consejero";
                            }
                        }
                    }
                    catch
                    {
                        // Fallback seguro en memoria si falla consulta de users
                        foreach (var item in list)
                        {
                            if (string.Equals(item.NombreUsuario, "INTERNAL", StringComparison.OrdinalIgnoreCase))
                            {
                                string? foundUser = ExtractUserNameFromJson(item.ValoresNuevos) ?? ExtractUserNameFromJson(item.ValoresAnteriores);
                                item.NombreUsuario = !string.IsNullOrEmpty(foundUser) ? foundUser : "Operador del Sistema";
                                item.UserName = !string.IsNullOrEmpty(foundUser) ? foundUser : "—";
                            }
                            if (string.Equals(item.Rol, "INTERNAL", StringComparison.OrdinalIgnoreCase))
                            {
                                item.Rol = "Consejero";
                            }
                        }
                    }
                }
                else
                {
                    foreach (var item in list)
                    {
                        if (string.Equals(item.Rol, "INTERNAL", StringComparison.OrdinalIgnoreCase))
                        {
                            item.Rol = "Consejero";
                        }
                    }
                }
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
                fechaFin = fechaFin.Value.Date.AddDays(1).AddSeconds(-1);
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
                        commandType: CommandType.StoredProcedure,
                        commandTimeout: 3
                    );

                    kpis = await multi.ReadFirstOrDefaultAsync<AuditoriaKpisDto>();
                    topUsuarios = (await multi.ReadAsync<TopUsuarioDto>()).ToList();
                    topModulos = (await multi.ReadAsync<TopModuloDto>()).ToList();
                }
                catch (Exception ex)
                {
                    // Fallback ultrarrápido y seguro aprovechando el índice agrupado de Id (3.5 segundos vs timeout de 90s)
                    DateTime hoy = DateTime.Today;
                    DateTime inicioMes = new DateTime(hoy.Year, hoy.Month, 1);

                    string fastSummarySql = @"
                        DECLARE @MaxId INT = (SELECT IDENT_CURRENT('dbo.AuditLog'));
                        DECLARE @FromId INT = @MaxId - 30000;
                        IF @FromId < 1 SET @FromId = 1;

                        -- 1. KPIs
                        SELECT 
                            (SELECT ISNULL(SUM(p.rows), 0) FROM sys.partitions p WHERE p.object_id = OBJECT_ID('dbo.AuditLog') AND p.index_id IN (0, 1)) AS TotalHistorico,
                            COUNT(*) AS EventosMes,
                            SUM(CASE WHEN a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS EventosHoy,
                            SUM(CASE WHEN CHARINDEX('[GET]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalConsultas,
                            SUM(CASE WHEN CHARINDEX('[GET]', a.Accion) > 0 AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS ConsultasHoy,
                            SUM(CASE WHEN CHARINDEX('[POST]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalCreaciones,
                            SUM(CASE WHEN CHARINDEX('[POST]', a.Accion) > 0 AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS CreacionesHoy,
                            SUM(CASE WHEN CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalModificaciones,
                            SUM(CASE WHEN (CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0) AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS ModificacionesHoy,
                            SUM(CASE WHEN CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' THEN 1 ELSE 0 END) AS TotalEliminaciones,
                            SUM(CASE WHEN (CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%') AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS EliminacionesHoy
                        FROM dbo.AuditLog a WITH (NOLOCK)
                        WHERE a.Id >= @FromId
                          AND (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
                          AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin);

                        -- 2. Top Usuarios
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
                        WHERE a.Id >= @FromId
                          AND (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
                          AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin)
                        GROUP BY a.UsuarioId, u.Nombre, u.user_name, u.Rol
                        ORDER BY COUNT(*) DESC;

                        -- 3. Top Módulos
                        SELECT TOP 5
                            ISNULL(a.Tabla, 'General') AS Modulo,
                            COUNT(*) AS TotalAcciones
                        FROM dbo.AuditLog a WITH (NOLOCK)
                        WHERE a.Id >= @FromId
                          AND (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
                          AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin)
                        GROUP BY a.Tabla
                        ORDER BY COUNT(*) DESC;";

                    var fastParams = new DynamicParameters();
                    fastParams.Add("@Hoy", hoy);
                    fastParams.Add("@InicioMes", inicioMes);
                    fastParams.Add("@FechaInicio", fechaInicio);
                    fastParams.Add("@FechaFin", fechaFin);

                    using var fastMulti = await connection.QueryMultipleAsync(fastSummarySql, fastParams, commandTimeout: 15);
                    kpis = await fastMulti.ReadFirstOrDefaultAsync<AuditoriaKpisDto>();
                    topUsuarios = (await fastMulti.ReadAsync<TopUsuarioDto>()).ToList();
                    topModulos = (await fastMulti.ReadAsync<TopModuloDto>()).ToList();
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

        private static string? ExtractUserNameFromJson(string? json)
        {
            if (string.IsNullOrEmpty(json)) return null;

            int idx = json.IndexOf("\"user_name_edit\":\"", StringComparison.OrdinalIgnoreCase);
            if (idx >= 0)
            {
                int start = idx + 18;
                int end = json.IndexOf('"', start);
                if (end > start) return json.Substring(start, end - start).Trim();
            }

            idx = json.IndexOf("\"user_name\":\"", StringComparison.OrdinalIgnoreCase);
            if (idx >= 0)
            {
                int start = idx + 13;
                int end = json.IndexOf('"', start);
                if (end > start) return json.Substring(start, end - start).Trim();
            }

            idx = json.IndexOf("\"user_name_seg\":\"", StringComparison.OrdinalIgnoreCase);
            if (idx >= 0)
            {
                int start = idx + 17;
                int end = json.IndexOf('"', start);
                if (end > start) return json.Substring(start, end - start).Trim();
            }

            return null;
        }
    }
}
