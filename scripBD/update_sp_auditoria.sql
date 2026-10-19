CREATE OR ALTER PROCEDURE dbo.sp_Auditoria_ConsultarLogs
    @FechaInicio DATETIME = NULL,
    @FechaFin DATETIME = NULL,
    @TipoAccion VARCHAR(20) = NULL,     -- 'CONSULTA', 'CREACION', 'MODIFICACION', 'ELIMINACION', o 'GET', 'POST', 'PUT', 'DELETE'
    @Modulo VARCHAR(100) = NULL,         -- Filtrar por módulo/ruta (ej. 'Buscadores', 'Vacantes', 'Citas')
    @UsuarioId INT = NULL,              -- Filtrar por ID de usuario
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

    -- Caso 1: Consulta general sin filtros (ej. widget en vivo con pageSize = 4)
    -- Utiliza el Clustered Index de Id en reversa y metadata de partición (Responde en < 5ms)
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
            @TotalRegistros AS TotalRegistros
        FROM dbo.AuditLog a WITH (NOLOCK)
        LEFT JOIN dbo.Users u WITH (NOLOCK) ON a.UsuarioId = u.CveUser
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
        WHERE 
            (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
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
