USE [dbempleos];
GO

-- 1. Stored Procedure para insertar en AuditLog
IF OBJECT_ID('dbo.SP_InsertAuditLog', 'P') IS NOT NULL
    DROP PROCEDURE dbo.SP_InsertAuditLog;
GO

CREATE PROCEDURE dbo.SP_InsertAuditLog
    @UsuarioId INT = NULL,
    @UserType VARCHAR(20) = NULL,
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

-- 2. Tabla para Contador de Llamadas Call Center
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CallCenterLlamadas' AND type = 'U')
BEGIN
    CREATE TABLE dbo.CallCenterLlamadas (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UsuarioId INT NOT NULL, -- El id del consejero / call center
        TipoAtencion VARCHAR(50) NOT NULL, -- ej. 'Creacion Cita', 'Seguimiento', 'Postulacion', 'Perfil'
        SolicitanteId INT NULL,
        CitaId INT NULL,
        VacanteId INT NULL,
        DuracionMinutos INT NULL,
        Observaciones VARCHAR(MAX) NULL,
        FechaRegistro DATETIME DEFAULT GETDATE()
    );
END
GO

-- 3. Stored Procedure para registrar una llamada
IF OBJECT_ID('dbo.SP_RegistrarLlamada', 'P') IS NOT NULL
    DROP PROCEDURE dbo.SP_RegistrarLlamada;
GO

CREATE PROCEDURE dbo.SP_RegistrarLlamada
    @UsuarioId INT,
    @TipoAtencion VARCHAR(50),
    @SolicitanteId INT = NULL,
    @CitaId INT = NULL,
    @VacanteId INT = NULL,
    @DuracionMinutos INT = NULL,
    @Observaciones VARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.CallCenterLlamadas (
        UsuarioId, 
        TipoAtencion, 
        SolicitanteId, 
        CitaId, 
        VacanteId, 
        DuracionMinutos, 
        Observaciones, 
        FechaRegistro
    )
    VALUES (
        @UsuarioId,
        @TipoAtencion,
        @SolicitanteId,
        @CitaId,
        @VacanteId,
        @DuracionMinutos,
        @Observaciones,
        GETDATE()
    );
    
    SELECT SCOPE_IDENTITY() AS LlamadaId;
END
GO

-- 4. Stored Procedure para obtener estadísticas de llamadas por consejero
IF OBJECT_ID('dbo.SP_GetConteoLlamadas', 'P') IS NOT NULL
    DROP PROCEDURE dbo.SP_GetConteoLlamadas;
GO

CREATE PROCEDURE dbo.SP_GetConteoLlamadas
    @UsuarioId INT,
    @FechaInicio DATETIME = NULL,
    @FechaFin DATETIME = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- Si no se proveen fechas, se toma el día de hoy
    IF @FechaInicio IS NULL SET @FechaInicio = CAST(GETDATE() AS DATE);
    IF @FechaFin IS NULL SET @FechaFin = GETDATE();
    
    -- Devolver conteo total y desglose por tipo
    SELECT 
        COUNT(Id) AS TotalLlamadas,
        SUM(CASE WHEN TipoAtencion = 'Creacion Cita' THEN 1 ELSE 0 END) AS LlamadasCitas,
        SUM(CASE WHEN TipoAtencion = 'Seguimiento' THEN 1 ELSE 0 END) AS LlamadasSeguimiento,
        SUM(CASE WHEN TipoAtencion = 'Postulacion' THEN 1 ELSE 0 END) AS LlamadasPostulacion,
        SUM(CASE WHEN TipoAtencion = 'Perfil' THEN 1 ELSE 0 END) AS LlamadasPerfil
    FROM dbo.CallCenterLlamadas
    WHERE UsuarioId = @UsuarioId
      AND FechaRegistro >= @FechaInicio 
      AND FechaRegistro <= @FechaFin;
END
GO

IF OBJECT_ID('dbo.sp_GetConsejerosEmpleo', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetConsejerosEmpleo;
GO

CREATE PROCEDURE dbo.sp_GetConsejerosEmpleo
    @CveUnOperativa INT = NULL,
    @ForSupervisors BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    SELECT DISTINCT
        u.CveUser AS id,
        a.Nombre AS aNombre,
        a.Paterrno AS aPaterno,
        a.Materno AS aMaterno,
        u.Nombre AS uNombre,
        u.user_name AS uUserName,
        ISNULL(u.Email, '') AS email,
        u.Activo AS activo
    FROM Users u
    INNER JOIN Acceso_Web a ON u.user_name = a.UserName
    INNER JOIN CatUnOperativa o ON u.CveUnOperativa = o.CveUnOperativa
    WHERE u.Activo = 1 
      AND a.Activo = 1
    AND (
        -- Si hay oficina seleccionada, trae todos los usuarios de esa oficina
        (@CveUnOperativa IS NOT NULL AND @CveUnOperativa > 0 AND u.CveUnOperativa = @CveUnOperativa)
        OR 
        -- Si no hay oficina, trae los consejeros de todo el estado o por el flag de supervisores
        (
            (@CveUnOperativa IS NULL OR @CveUnOperativa = 0)
            AND
            (
                (@ForSupervisors = 1 AND u.IdRol >= 1 AND u.IdRol <= 6)
                OR
                (@ForSupervisors = 0 AND (u.IdRol = 2 OR u.Rol = 'Consejero' OR a.Role LIKE 'Consejero%'))
            )
        )
    )
END
GO

IF OBJECT_ID('dbo.sp_GetConsejerosEmpleo', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetConsejerosEmpleo;
GO

CREATE PROCEDURE dbo.sp_GetConsejerosEmpleo
    @CveUnOperativa INT = NULL,
    @ForSupervisors BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    SELECT DISTINCT
        u.CveUser AS id,
        a.Nombre AS aNombre,
        a.Paterrno AS aPaterno,
        a.Materno AS aMaterno,
        u.Nombre AS uNombre,
        u.user_name AS uUserName,
        ISNULL(u.Email, '') AS email,
        u.Activo AS activo
    FROM Users u
    INNER JOIN Acceso_Web a ON u.user_name = a.UserName
    INNER JOIN CatUnOperativa o ON u.CveUnOperativa = o.CveUnOperativa
    WHERE u.Activo = 1 
      AND o.CveUnOperativa = @CveUnOperativa;
END
GO
