-- ==============================================================================
-- sprint46_auditoria_sistema.sql
-- Auditoría Integral del Sistema: Monitoreo 360° de Operaciones, Consultas y Bajas
-- ==============================================================================
USE [dbempleos];
GO

-- 1. SP_InsertAuditLog (Aseguramos que el procedimiento esté actualizado)
IF OBJECT_ID('dbo.SP_InsertAuditLog', 'P') IS NOT NULL
    DROP PROCEDURE dbo.SP_InsertAuditLog;
GO

CREATE PROCEDURE dbo.SP_InsertAuditLog
    @UsuarioId INT = NULL,
    @UserType VARCHAR(50) = NULL,
    @Accion VARCHAR(100),
    @Tabla VARCHAR(100) = NULL,
    @FilaId INT = NULL,
    @ValoresAnteriores VARCHAR(MAX) = NULL,
    @ValoresNuevos VARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO dbo.AuditLog (
        UsuarioId, 
        UserType, 
        Accion, 
        Tabla, 
        FilaId, 
        ValoresAnteriores, 
        ValoresNuevos, 
        FechaRegistro
    )
    VALUES (
        @UsuarioId,
        @UserType,
        @Accion,
        @Tabla,
        @FilaId,
        @ValoresAnteriores,
        @ValoresNuevos,
        GETDATE()
    );
END
GO

-- 2. Stored Procedure: sp_Auditoria_ConsultarLogs
-- Consulta paginada y filtrada con datos del usuario responsable
IF OBJECT_ID('dbo.sp_Auditoria_ConsultarLogs', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Auditoria_ConsultarLogs;
GO

CREATE PROCEDURE dbo.sp_Auditoria_ConsultarLogs
    @FechaInicio DATETIME = NULL,
    @FechaFin DATETIME = NULL,
    @TipoAccion VARCHAR(20) = NULL,     -- 'CONSULTA', 'CREACION', 'MODIFICACION', 'ELIMINACION', o 'GET', 'POST', 'PUT', 'DELETE'
    @Modulo VARCHAR(100) = NULL,         -- Filtrar por módulo/ruta (ej. 'Buscadores', 'Vacantes', 'Citas')
    @UsuarioId INT = NULL,              -- Filtrar por ID de usuario
    @Busqueda VARCHAR(150) = NULL,      -- Búsqueda textual libre (en acción, motivo, usuario, valores)
    @Page INT = 1,
    @PageSize INT = 25
AS
BEGIN
    SET NOCOUNT ON;

    IF @Page < 1 SET @Page = 1;
    IF @PageSize < 1 SET @PageSize = 25;
    IF @PageSize > 200 SET @PageSize = 200;

    DECLARE @Offset INT = (@Page - 1) * @PageSize;

    -- CTE con datos filtrados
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
            -- Filtro de fecha
            (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
            AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin)
            -- Filtro por usuario
            AND (@UsuarioId IS NULL OR a.UsuarioId = @UsuarioId)
            -- Filtro por tipo de acción
            AND (
                @TipoAccion IS NULL OR @TipoAccion = '' OR @TipoAccion = 'TODOS'
                OR (@TipoAccion IN ('CONSULTA', 'GET') AND (CHARINDEX('[GET]', a.Accion) > 0 OR a.Accion LIKE '%Consultar%'))
                OR (@TipoAccion IN ('CREACION', 'POST') AND (CHARINDEX('[POST]', a.Accion) > 0 OR a.Accion LIKE '%Crear%'))
                OR (@TipoAccion IN ('MODIFICACION', 'PUT', 'PATCH') AND (CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 OR a.Accion LIKE '%Actualizar%'))
                OR (@TipoAccion IN ('ELIMINACION', 'DELETE') AND (CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%'))
            )
            -- Filtro por módulo/tabla
            AND (
                @Modulo IS NULL OR @Modulo = '' OR @Modulo = 'TODOS'
                OR a.Tabla LIKE '%' + @Modulo + '%'
                OR a.Accion LIKE '%' + @Modulo + '%'
            )
            -- Filtro de búsqueda textual
            AND (
                @Busqueda IS NULL OR @Busqueda = ''
                OR u.Nombre LIKE '%' + @Busqueda + '%'
                OR u.user_name LIKE '%' + @Busqueda + '%'
                OR a.Accion LIKE '%' + @Busqueda + '%'
                OR a.Tabla LIKE '%' + @Busqueda + '%'
                OR a.ValoresAnteriores LIKE '%' + @Busqueda + '%'
                OR a.ValoresNuevos LIKE '%' + @Busqueda + '%'
            )
    )
    SELECT 
        af.*,
        COUNT(*) OVER() AS TotalRegistros
    FROM AuditFiltrada af
    ORDER BY af.FechaRegistro DESC, af.Id DESC
    OFFSET @Offset ROWS
    FETCH NEXT @PageSize ROWS ONLY;
END
GO

-- 3. Stored Procedure: sp_Auditoria_Resumen
-- Métricas en tiempo real de operaciones, consultas y eliminaciones
IF OBJECT_ID('dbo.sp_Auditoria_Resumen', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Auditoria_Resumen;
GO

CREATE PROCEDURE dbo.sp_Auditoria_Resumen
    @FechaInicio DATETIME = NULL,
    @FechaFin DATETIME = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Hoy DATETIME = CAST(CONVERT(VARCHAR, GETDATE(), 23) AS DATETIME);
    DECLARE @InicioMes DATETIME = DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1);

    -- 1. Resumen General
    SELECT 
        COUNT(*) AS TotalHistorico,
        SUM(CASE WHEN a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS EventosHoy,
        SUM(CASE WHEN a.FechaRegistro >= @InicioMes THEN 1 ELSE 0 END) AS EventosMes,
        -- Consultas
        SUM(CASE WHEN CHARINDEX('[GET]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalConsultas,
        SUM(CASE WHEN CHARINDEX('[GET]', a.Accion) > 0 AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS ConsultasHoy,
        -- Altas
        SUM(CASE WHEN CHARINDEX('[POST]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalCreaciones,
        SUM(CASE WHEN CHARINDEX('[POST]', a.Accion) > 0 AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS CreacionesHoy,
        -- Modificaciones
        SUM(CASE WHEN CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0 THEN 1 ELSE 0 END) AS TotalModificaciones,
        SUM(CASE WHEN (CHARINDEX('[PUT]', a.Accion) > 0 OR CHARINDEX('[PATCH]', a.Accion) > 0) AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS ModificacionesHoy,
        -- Eliminaciones / Cancelaciones
        SUM(CASE WHEN CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%' THEN 1 ELSE 0 END) AS TotalEliminaciones,
        SUM(CASE WHEN (CHARINDEX('[DELETE]', a.Accion) > 0 OR a.Accion LIKE '%Eliminar%' OR a.Accion LIKE '%Baja%') AND a.FechaRegistro >= @Hoy THEN 1 ELSE 0 END) AS EliminacionesHoy
    FROM dbo.AuditLog a WITH (NOLOCK)
    WHERE (@FechaInicio IS NULL OR a.FechaRegistro >= @FechaInicio)
      AND (@FechaFin IS NULL OR a.FechaRegistro <= @FechaFin);

    -- 2. Top 5 Usuarios más activos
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
    ORDER BY COUNT(*) DESC;

    -- 3. Top 5 Módulos más utilizados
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
    ORDER BY COUNT(*) DESC;
END
GO
