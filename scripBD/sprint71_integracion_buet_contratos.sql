-- ==============================================================================
-- SPRINT 71: CONTRATO COMPLETO DE INTEGRACIÓN BUET <-> MICROSERVICIO <-> SIVILAB
-- 1. NoPostulacion (GUID único) en EnvioSeguimiento
-- 2. Tabla de Idempotencia por CorrelationId (Regla transversal #2)
-- 3. Tabla BuzonBuetPostulaciones para recibir POSTULACION_CREADA desde BUET
-- 4. Columnas CorrelationId / EstadoValidacion / EntidadIdSivilab en Buzón BUET
-- 5. Stored Procedures oficiales para idempotencia y recepción
-- ==============================================================================

USE [dbempleos];
GO

-- 1. GUID único NoPostulacion en EnvioSeguimiento
IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'EnvioSeguimiento')
BEGIN
    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('EnvioSeguimiento') AND name = 'NoPostulacion')
    BEGIN
        ALTER TABLE [dbo].[EnvioSeguimiento] ADD [NoPostulacion] VARCHAR(50) NULL;
        PRINT '  - Columna NoPostulacion agregada a EnvioSeguimiento.';
    END
END
GO

IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('EnvioSeguimiento') AND name = 'NoPostulacion')
BEGIN
    UPDATE [dbo].[EnvioSeguimiento]
    SET [NoPostulacion] = LOWER(NEWID())
    WHERE [NoPostulacion] IS NULL OR LTRIM(RTRIM([NoPostulacion])) = '';

    IF NOT EXISTS (SELECT 1 FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID('EnvioSeguimiento') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID('EnvioSeguimiento'), 'NoPostulacion', 'ColumnId'))
        ALTER TABLE [dbo].[EnvioSeguimiento] ADD CONSTRAINT DF_EnvioSeguimiento_NoPostulacion DEFAULT (LOWER(NEWID())) FOR [NoPostulacion];

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID('EnvioSeguimiento') AND name = 'UQ_EnvioSeguimiento_NoPostulacion')
        CREATE UNIQUE NONCLUSTERED INDEX UQ_EnvioSeguimiento_NoPostulacion ON [dbo].[EnvioSeguimiento]([NoPostulacion]) WHERE [NoPostulacion] IS NOT NULL;
END
GO

-- 2. Tabla de Idempotencia por CorrelationId (Garantiza no duplicar ante reintentos)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'BuetIdempotencyLog')
BEGIN
    CREATE TABLE [dbo].[BuetIdempotencyLog] (
        [Id]               INT            IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [CorrelationId]    VARCHAR(100)   NOT NULL,
        [TipoEvento]       VARCHAR(80)    NOT NULL,
        [TipoEntidad]      VARCHAR(30)    NOT NULL,
        [EntidadIdOrigen]  VARCHAR(100)   NULL,
        [EstadoValidacion] VARCHAR(30)    NOT NULL DEFAULT 'PENDIENTE',
        [EntidadIdSivilab] VARCHAR(100)   NULL,
        [MotivoRechazo]    NVARCHAR(500)  NULL,
        [IdBuzon]          INT            NULL,
        [FechaRegistro]    DATETIME       NOT NULL DEFAULT GETUTCDATE(),
        [FechaActualizacion] DATETIME     NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE UNIQUE NONCLUSTERED INDEX UQ_BuetIdempotencyLog_CorrelationId ON [dbo].[BuetIdempotencyLog]([CorrelationId]);
    PRINT '  - Tabla BuetIdempotencyLog creada exitosamente.';
END
GO

-- 3. Tabla BuzonBuetPostulaciones para recibir POSTULACION_CREADA desde BUET
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'BuzonBuetPostulaciones')
BEGIN
    CREATE TABLE [dbo].[BuzonBuetPostulaciones] (
        [IdBuzon]           INT            IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [CorrelationId]     VARCHAR(100)   NULL,
        [IdPostulacionBuet] VARCHAR(100)   NULL,
        [VacanteIdBuet]     VARCHAR(100)   NULL,
        [CandidatoIdBuet]   VARCHAR(100)   NULL,
        [EstatusPostulacion] VARCHAR(40)   NULL,
        [FechaPostulacion]  DATETIME       NULL,
        [RawJson]           NVARCHAR(MAX)  NULL,
        [Estado]            VARCHAR(30)    NOT NULL DEFAULT 'PENDIENTE',
        [FechaRecepcion]    DATETIME       NOT NULL DEFAULT GETUTCDATE(),
        [ProcesadoPor]      NVARCHAR(100)  NULL,
        [FechaProcesamiento] DATETIME      NULL
    );
    PRINT '  - Tabla BuzonBuetPostulaciones creada exitosamente.';
END
GO

-- 4. SP: sp_Bue_VerificarIdempotencia
CREATE OR ALTER PROCEDURE [dbo].[sp_Bue_VerificarIdempotencia]
    @CorrelationId VARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP 1
        [Id],
        [CorrelationId],
        [TipoEvento],
        [TipoEntidad],
        [EntidadIdOrigen],
        [EstadoValidacion],
        [EntidadIdSivilab],
        [MotivoRechazo],
        [IdBuzon]
    FROM [dbo].[BuetIdempotencyLog] WITH (NOLOCK)
    WHERE [CorrelationId] = @CorrelationId;
END
GO

-- 5. SP: sp_Bue_GuardarIdempotencia
CREATE OR ALTER PROCEDURE [dbo].[sp_Bue_GuardarIdempotencia]
    @CorrelationId    VARCHAR(100),
    @TipoEvento       VARCHAR(80),
    @TipoEntidad      VARCHAR(30),
    @EntidadIdOrigen  VARCHAR(100) = NULL,
    @EstadoValidacion VARCHAR(30),
    @EntidadIdSivilab VARCHAR(100) = NULL,
    @MotivoRechazo    NVARCHAR(500) = NULL,
    @IdBuzon          INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1 FROM [dbo].[BuetIdempotencyLog] WHERE [CorrelationId] = @CorrelationId)
    BEGIN
        UPDATE [dbo].[BuetIdempotencyLog]
        SET [EstadoValidacion] = @EstadoValidacion,
            [EntidadIdSivilab] = ISNULL(@EntidadIdSivilab, [EntidadIdSivilab]),
            [MotivoRechazo]    = @MotivoRechazo,
            [IdBuzon]          = ISNULL(@IdBuzon, [IdBuzon]),
            [FechaActualizacion] = GETUTCDATE()
        WHERE [CorrelationId] = @CorrelationId;
    END
    ELSE
    BEGIN
        INSERT INTO [dbo].[BuetIdempotencyLog]
        ([CorrelationId], [TipoEvento], [TipoEntidad], [EntidadIdOrigen], [EstadoValidacion], [EntidadIdSivilab], [MotivoRechazo], [IdBuzon])
        VALUES
        (@CorrelationId, @TipoEvento, @TipoEntidad, @EntidadIdOrigen, @EstadoValidacion, @EntidadIdSivilab, @MotivoRechazo, @IdBuzon);
    END
END
GO

-- 6. SP: sp_Bue_RecibirPostulacion
CREATE OR ALTER PROCEDURE [dbo].[sp_Bue_RecibirPostulacion]
    @CorrelationId      VARCHAR(100) = NULL,
    @IdPostulacionBuet  VARCHAR(100) = NULL,
    @VacanteIdBuet      VARCHAR(100) = NULL,
    @CandidatoIdBuet    VARCHAR(100) = NULL,
    @EstatusPostulacion VARCHAR(40)  = 'ENVIADO',
    @RawJson            NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO [dbo].[BuzonBuetPostulaciones]
    ([CorrelationId], [IdPostulacionBuet], [VacanteIdBuet], [CandidatoIdBuet], [EstatusPostulacion], [FechaPostulacion], [RawJson], [Estado])
    VALUES
    (@CorrelationId, @IdPostulacionBuet, @VacanteIdBuet, @CandidatoIdBuet, @EstatusPostulacion, GETUTCDATE(), @RawJson, 'PENDIENTE');

    SELECT SCOPE_IDENTITY() AS IdBuzon;
END
GO

PRINT 'Sprint 71 completado exitosamente.';
GO
