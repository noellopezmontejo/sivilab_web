-- =================================================================================
-- SPRINT 64: SP AUDITORIA SISTEMA - RESOLUCION DE CONSEJEROS Y ELIMINACION DE INTERNAL
-- 1. Resuelve el nombre real del usuario consejero a partir de UsuarioId o ValoresNuevos/Anteriores
-- 2. Elimina la leyenda 'INTERNAL', sustituyéndola por el nombre real o por 'Operador del Sistema'
-- 3. Permite filtrar específicamente por @UsuarioId relacionándolo con CveUser y user_name
-- =================================================================================

IF OBJECT_ID('dbo.sp_Auditoria_ConsultarLogs', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Auditoria_ConsultarLogs;
GO

CREATE PROCEDURE dbo.sp_Auditoria_ConsultarLogs
    @FechaInicio DATETIME = NULL,
    @FechaFin DATETIME = NULL,
    @TipoAccion VARCHAR(20) = NULL,     -- 'CONSULTA', 'CREACION', 'MODIFICACION', 'ELIMINACION', o 'GET', 'POST', 'PUT', 'DELETE'
    @Modulo VARCHAR(100) = NULL,         -- Filtrar por módulo/ruta (ej. 'Buscadores', 'Vacantes', 'Citas')
    @UsuarioId INT = NULL,              -- Filtrar por ID de usuario / consejero
    @Busqueda VARCHAR(150) = NULL,      -- Búsqueda textual libre
    @Page INT = 1,
    @PageSize INT = 25
AS
BEGIN
    SET NOCOUNT ON;

    IF @Page < 1 SET @Page = 1;
    IF @PageSize < 1 SET @PageSize = 25;
    IF @PageSize > 200 SET @PageSize = 200;

    DECLARE @Offset INT = (@Page - 1) * @PageSize;
    DECLARE @TotalRegistros INT = 0;
    DECLARE @TargetUserName VARCHAR(100) = NULL;

    IF @UsuarioId IS NOT NULL
    BEGIN
        SELECT TOP 1 @TargetUserName = user_name 
        FROM dbo.Users WITH (NOLOCK) 
        WHERE CveUser = @UsuarioId;
    END

    -- Caso 1: Consulta general sin filtros (ej. widget en vivo de monitoreo)
    IF @FechaInicio IS NULL AND @FechaFin IS NULL AND @UsuarioId IS NULL 
       AND (@TipoAccion IS NULL OR @TipoAccion = '' OR @TipoAccion = 'TODOS')
       AND (@Modulo IS NULL OR @Modulo = '' OR @Modulo = 'TODOS')
       AND (@Busqueda IS NULL OR @Busqueda = '')
    BEGIN
        SELECT @TotalRegistros = ISNULL(SUM(p.rows), 0)
        FROM sys.partitions p
        WHERE p.object_id = OBJECT_ID('dbo.AuditLog') AND p.index_id IN (0, 1);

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
            @TotalRegistros AS TotalRegistros
        FROM dbo.AuditLog a WITH (NOLOCK)
        CROSS APPLY (
            SELECT 
                CASE 
                    WHEN a.ValoresNuevos LIKE '%"user_name_edit":"%' THEN 
                        SUBSTRING(a.ValoresNuevos, CHARINDEX('"user_name_edit":"', a.ValoresNuevos) + 18, 
                            NULLIF(CHARINDEX('"', a.ValoresNuevos, CHARINDEX('"user_name_edit":"', a.ValoresNuevos) + 18), 0) - (CHARINDEX('"user_name_edit":"', a.ValoresNuevos) + 18))
                    WHEN a.ValoresNuevos LIKE '%"user_name":"%' THEN 
                        SUBSTRING(a.ValoresNuevos, CHARINDEX('"user_name":"', a.ValoresNuevos) + 13, 
                            NULLIF(CHARINDEX('"', a.ValoresNuevos, CHARINDEX('"user_name":"', a.ValoresNuevos) + 13), 0) - (CHARINDEX('"user_name":"', a.ValoresNuevos) + 13))
                    WHEN a.ValoresAnteriores LIKE '%"user_name":"%' THEN 
                        SUBSTRING(a.ValoresAnteriores, CHARINDEX('"user_name":"', a.ValoresAnteriores) + 13, 
                            NULLIF(CHARINDEX('"', a.ValoresAnteriores, CHARINDEX('"user_name":"', a.ValoresAnteriores) + 13), 0) - (CHARINDEX('"user_name":"', a.ValoresAnteriores) + 13))
                    ELSE NULL 
                END AS ExtractedUserName
        ) ex
        LEFT JOIN dbo.Users u1 WITH (NOLOCK) ON a.UsuarioId = u1.CveUser
        LEFT JOIN dbo.Users u2 WITH (NOLOCK) ON u1.CveUser IS NULL AND ex.ExtractedUserName IS NOT NULL AND u2.user_name = ex.ExtractedUserName
        ORDER BY a.Id DESC
        OFFSET @Offset ROWS
        FETCH NEXT @PageSize ROWS ONLY
        OPTION (RECOMPILE);

        RETURN;
    END

    -- Caso 2: Consulta con filtros específicos
    ;WITH AuditFiltrada AS (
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
            a.FechaRegistro
        FROM dbo.AuditLog a WITH (NOLOCK)
        CROSS APPLY (
            SELECT 
                CASE 
                    WHEN a.ValoresNuevos LIKE '%"user_name_edit":"%' THEN 
                        SUBSTRING(a.ValoresNuevos, CHARINDEX('"user_name_edit":"', a.ValoresNuevos) + 18, 
                            NULLIF(CHARINDEX('"', a.ValoresNuevos, CHARINDEX('"user_name_edit":"', a.ValoresNuevos) + 18), 0) - (CHARINDEX('"user_name_edit":"', a.ValoresNuevos) + 18))
                    WHEN a.ValoresNuevos LIKE '%"user_name":"%' THEN 
                        SUBSTRING(a.ValoresNuevos, CHARINDEX('"user_name":"', a.ValoresNuevos) + 13, 
                            NULLIF(CHARINDEX('"', a.ValoresNuevos, CHARINDEX('"user_name":"', a.ValoresNuevos) + 13), 0) - (CHARINDEX('"user_name":"', a.ValoresNuevos) + 13))
                    WHEN a.ValoresAnteriores LIKE '%"user_name":"%' THEN 
                        SUBSTRING(a.ValoresAnteriores, CHARINDEX('"user_name":"', a.ValoresAnteriores) + 13, 
                            NULLIF(CHARINDEX('"', a.ValoresAnteriores, CHARINDEX('"user_name":"', a.ValoresAnteriores) + 13), 0) - (CHARINDEX('"user_name":"', a.ValoresAnteriores) + 13))
                    ELSE NULL 
                END AS ExtractedUserName
        ) ex
        LEFT JOIN dbo.Users u1 WITH (NOLOCK) ON a.UsuarioId = u1.CveUser
        LEFT JOIN dbo.Users u2 WITH (NOLOCK) ON u1.CveUser IS NULL AND ex.ExtractedUserName IS NOT NULL AND u2.user_name = ex.ExtractedUserName
        WHERE 
            (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
            AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin)
            AND (
                @UsuarioId IS NULL 
                OR a.UsuarioId = @UsuarioId 
                OR u1.CveUser = @UsuarioId
                OR u2.CveUser = @UsuarioId
                OR (@TargetUserName IS NOT NULL AND ex.ExtractedUserName = @TargetUserName)
            )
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
                OR u1.Nombre LIKE '%' + @Busqueda + '%'
                OR u2.Nombre LIKE '%' + @Busqueda + '%'
                OR u1.user_name LIKE '%' + @Busqueda + '%'
                OR u2.user_name LIKE '%' + @Busqueda + '%'
                OR ex.ExtractedUserName LIKE '%' + @Busqueda + '%'
                OR a.Accion LIKE '%' + @Busqueda + '%'
                OR a.Tabla LIKE '%' + @Busqueda + '%'
                OR a.ValoresNuevos LIKE '%' + @Busqueda + '%'
            )
    )
    SELECT 
        af.*,
        COUNT(*) OVER() AS TotalRegistros
    FROM AuditFiltrada af
    ORDER BY af.Id DESC
    OFFSET @Offset ROWS
    FETCH NEXT @PageSize ROWS ONLY
    OPTION (RECOMPILE);
END
GO
