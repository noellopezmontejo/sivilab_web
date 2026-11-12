USE dbempleos;
GO

-- =====================================================================================
-- SPRINT 62: BACKUP AUTOMÁTICO, REINTENTOS DE SINCRONIZACIÓN, 
--           PREVENCIÓN DE DATOS ATORADOS Y SISTEMA DE NOTIFICACIONES MULTICANAL
-- =====================================================================================

-- 1. Agregar columnas de gestión de reintentos e integridad a las tablas de Staging
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Bue_Empresas_Pendientes]') AND name = 'Reintentos')
BEGIN
    ALTER TABLE [dbo].[Bue_Empresas_Pendientes] ADD 
        [Reintentos] INT NOT NULL DEFAULT 0,
        [MaxReintentos] INT NOT NULL DEFAULT 5,
        [UltimoError] NVARCHAR(MAX) NULL,
        [ProximoReintento] DATETIME NULL,
        [FechaUltimoIntento] DATETIME NULL,
        [HashIntegridad] VARCHAR(64) NULL;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Bue_Vacantes_Pendientes]') AND name = 'Reintentos')
BEGIN
    ALTER TABLE [dbo].[Bue_Vacantes_Pendientes] ADD 
        [Reintentos] INT NOT NULL DEFAULT 0,
        [MaxReintentos] INT NOT NULL DEFAULT 5,
        [UltimoError] NVARCHAR(MAX) NULL,
        [ProximoReintento] DATETIME NULL,
        [FechaUltimoIntento] DATETIME NULL,
        [HashIntegridad] VARCHAR(64) NULL;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Bue_Solicitantes_Pendientes]') AND name = 'Reintentos')
BEGIN
    ALTER TABLE [dbo].[Bue_Solicitantes_Pendientes] ADD 
        [Reintentos] INT NOT NULL DEFAULT 0,
        [MaxReintentos] INT NOT NULL DEFAULT 5,
        [UltimoError] NVARCHAR(MAX) NULL,
        [ProximoReintento] DATETIME NULL,
        [FechaUltimoIntento] DATETIME NULL,
        [HashIntegridad] VARCHAR(64) NULL;
END
GO

-- 2. Tabla Inmutable de Respaldo Automático y Auditoría Histórica (Backup Engine)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Bue_Buzon_Backup]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Bue_Buzon_Backup](
        [IdBackup] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [TipoEntidad] NVARCHAR(50) NOT NULL, -- EMPRESA, VACANTE, SOLICITANTE, LOTE_PULL, LOTE_PUSH
        [IdOrigen] INT NULL,
        [IdBue] INT NULL,
        [IdSivilab] INT NULL,
        [Direccion] NVARCHAR(20) NOT NULL, -- ENTRANTE, SALIENTE
        [PayloadJson] NVARCHAR(MAX) NOT NULL,
        [HashSha256] VARCHAR(64) NOT NULL,
        [EstatusSync] NVARCHAR(50) NOT NULL DEFAULT 'Respaldado', -- Respaldado, Restaurado, Atorado, Exito
        [Motivo] NVARCHAR(250) NULL,
        [FechaRegistro] DATETIME NOT NULL DEFAULT GETDATE(),
        [DetalleTecnico] NVARCHAR(MAX) NULL
    );

    CREATE NONCLUSTERED INDEX [IX_Bue_Buzon_Backup_Tipo_Fecha] 
    ON [dbo].[Bue_Buzon_Backup] ([TipoEntidad], [FechaRegistro] DESC);

    CREATE NONCLUSTERED INDEX [IX_Bue_Buzon_Backup_Hash] 
    ON [dbo].[Bue_Buzon_Backup] ([HashSha256]);
END
GO

-- =====================================================================================
-- 3. STORED PROCEDURES DE BACKUP AUTOMÁTICO
-- =====================================================================================

IF OBJECT_ID('sp_Bue_Buzon_CrearBackup', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_CrearBackup;
GO
CREATE PROCEDURE sp_Bue_Buzon_CrearBackup
    @TipoEntidad NVARCHAR(50),
    @IdOrigen INT = NULL,
    @IdBue INT = NULL,
    @IdSivilab INT = NULL,
    @Direccion NVARCHAR(20),
    @PayloadJson NVARCHAR(MAX),
    @HashSha256 VARCHAR(64),
    @EstatusSync NVARCHAR(50) = 'Respaldado',
    @Motivo NVARCHAR(250) = 'Auto-Backup Recepción',
    @DetalleTecnico NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO Bue_Buzon_Backup (
        TipoEntidad, IdOrigen, IdBue, IdSivilab, Direccion,
        PayloadJson, HashSha256, EstatusSync, Motivo, FechaRegistro, DetalleTecnico
    )
    VALUES (
        @TipoEntidad, @IdOrigen, @IdBue, @IdSivilab, @Direccion,
        @PayloadJson, @HashSha256, @EstatusSync, @Motivo, GETDATE(), @DetalleTecnico
    );

    SELECT SCOPE_IDENTITY() AS IdBackup;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ListarBackups', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ListarBackups;
GO
CREATE PROCEDURE sp_Bue_Buzon_ListarBackups
    @TipoEntidad NVARCHAR(50) = NULL,
    @Top INT = 50
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP (@Top)
        IdBackup,
        TipoEntidad,
        IdOrigen,
        IdBue,
        IdSivilab,
        Direccion,
        PayloadJson,
        HashSha256,
        EstatusSync,
        Motivo,
        FechaRegistro,
        DetalleTecnico
    FROM Bue_Buzon_Backup
    WHERE (@TipoEntidad IS NULL OR @TipoEntidad = '' OR TipoEntidad = @TipoEntidad)
    ORDER BY IdBackup DESC;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_RestaurarDesdeBackup', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_RestaurarDesdeBackup;
GO
CREATE PROCEDURE sp_Bue_Buzon_RestaurarDesdeBackup
    @IdBackup BIGINT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @TipoEntidad NVARCHAR(50);
    DECLARE @IdOrigen INT;
    DECLARE @IdBue INT;
    DECLARE @PayloadJson NVARCHAR(MAX);
    DECLARE @HashSha256 VARCHAR(64);

    SELECT 
        @TipoEntidad = TipoEntidad,
        @IdOrigen = IdOrigen,
        @IdBue = IdBue,
        @PayloadJson = PayloadJson,
        @HashSha256 = HashSha256
    FROM Bue_Buzon_Backup
    WHERE IdBackup = @IdBackup;

    IF @TipoEntidad IS NULL
    BEGIN
        SELECT 0 AS Exito, 'Backup no encontrado' AS Mensaje;
        RETURN;
    END

    -- Restaurar según entidad
    IF @TipoEntidad = 'EMPRESA'
    BEGIN
        IF EXISTS (SELECT 1 FROM Bue_Empresas_Pendientes WHERE Id = @IdOrigen)
        BEGIN
            UPDATE Bue_Empresas_Pendientes
            SET Estatus = 'Pendiente',
                Reintentos = 0,
                UltimoError = 'Restaurado desde Backup #' + CAST(@IdBackup AS VARCHAR(20)),
                ProximoReintento = NULL,
                JsonData = @PayloadJson
            WHERE Id = @IdOrigen;
        END
        ELSE
        BEGIN
            INSERT INTO Bue_Empresas_Pendientes (IdBue, JsonData, Estatus, Reintentos, HashIntegridad)
            VALUES (@IdBue, @PayloadJson, 'Pendiente', 0, @HashSha256);
        END
    END
    ELSE IF @TipoEntidad = 'VACANTE'
    BEGIN
        IF EXISTS (SELECT 1 FROM Bue_Vacantes_Pendientes WHERE Id = @IdOrigen)
        BEGIN
            UPDATE Bue_Vacantes_Pendientes
            SET Estatus = 'Pendiente',
                Reintentos = 0,
                UltimoError = 'Restaurado desde Backup #' + CAST(@IdBackup AS VARCHAR(20)),
                ProximoReintento = NULL,
                JsonData = @PayloadJson
            WHERE Id = @IdOrigen;
        END
        ELSE
        BEGIN
            INSERT INTO Bue_Vacantes_Pendientes (IdBue, JsonData, Estatus, Reintentos, HashIntegridad)
            VALUES (@IdBue, @PayloadJson, 'Pendiente', 0, @HashSha256);
        END
    END
    ELSE IF @TipoEntidad = 'SOLICITANTE'
    BEGIN
        IF EXISTS (SELECT 1 FROM Bue_Solicitantes_Pendientes WHERE Id = @IdOrigen)
        BEGIN
            UPDATE Bue_Solicitantes_Pendientes
            SET Estatus = 'Pendiente',
                Reintentos = 0,
                UltimoError = 'Restaurado desde Backup #' + CAST(@IdBackup AS VARCHAR(20)),
                ProximoReintento = NULL,
                JsonData = @PayloadJson
            WHERE Id = @IdOrigen;
        END
        ELSE
        BEGIN
            INSERT INTO Bue_Solicitantes_Pendientes (IdBue, JsonData, Estatus, Reintentos, HashIntegridad)
            VALUES (@IdBue, @PayloadJson, 'Pendiente', 0, @HashSha256);
        END
    END

    UPDATE Bue_Buzon_Backup
    SET EstatusSync = 'Restaurado',
        DetalleTecnico = 'Restaurado exitosamente el ' + CONVERT(VARCHAR(30), GETDATE(), 120)
    WHERE IdBackup = @IdBackup;

    SELECT 1 AS Exito, 'Registro restaurado exitosamente en cola pendiente' AS Mensaje;
END
GO

-- =====================================================================================
-- 4. STORED PROCEDURES DE GESTIÓN DE REINTENTOS Y PREVENCIÓN DE DATOS ATORADOS
-- =====================================================================================

IF OBJECT_ID('sp_Bue_Buzon_RegistrarReintento', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_RegistrarReintento;
GO
CREATE PROCEDURE sp_Bue_Buzon_RegistrarReintento
    @TipoEntidad NVARCHAR(50),
    @Id INT,
    @Error NVARCHAR(MAX),
    @MinutosSiguienteIntento INT = 5
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @ReintentosActuales INT = 0;
    DECLARE @MaxReintentos INT = 5;
    DECLARE @NuevoEstatus NVARCHAR(50) = 'Pendiente';
    DECLARE @IdBueRef INT = NULL;
    DECLARE @JsonDataRef NVARCHAR(MAX) = NULL;

    IF @TipoEntidad = 'EMPRESA'
    BEGIN
        SELECT @ReintentosActuales = Reintentos + 1, @MaxReintentos = MaxReintentos, @IdBueRef = IdBue, @JsonDataRef = JsonData
        FROM Bue_Empresas_Pendientes WHERE Id = @Id;

        IF @ReintentosActuales >= @MaxReintentos SET @NuevoEstatus = 'Atorado';

        UPDATE Bue_Empresas_Pendientes
        SET Reintentos = @ReintentosActuales,
            UltimoError = @Error,
            FechaUltimoIntento = GETDATE(),
            ProximoReintento = DATEADD(MINUTE, @MinutosSiguienteIntento, GETDATE()),
            Estatus = @NuevoEstatus
        WHERE Id = @Id;
    END
    ELSE IF @TipoEntidad = 'VACANTE'
    BEGIN
        SELECT @ReintentosActuales = Reintentos + 1, @MaxReintentos = MaxReintentos, @IdBueRef = IdBue, @JsonDataRef = JsonData
        FROM Bue_Vacantes_Pendientes WHERE Id = @Id;

        IF @ReintentosActuales >= @MaxReintentos SET @NuevoEstatus = 'Atorado';

        UPDATE Bue_Vacantes_Pendientes
        SET Reintentos = @ReintentosActuales,
            UltimoError = @Error,
            FechaUltimoIntento = GETDATE(),
            ProximoReintento = DATEADD(MINUTE, @MinutosSiguienteIntento, GETDATE()),
            Estatus = @NuevoEstatus
        WHERE Id = @Id;
    END
    ELSE IF @TipoEntidad = 'SOLICITANTE'
    BEGIN
        SELECT @ReintentosActuales = Reintentos + 1, @MaxReintentos = MaxReintentos, @IdBueRef = IdBue, @JsonDataRef = JsonData
        FROM Bue_Solicitantes_Pendientes WHERE Id = @Id;

        IF @ReintentosActuales >= @MaxReintentos SET @NuevoEstatus = 'Atorado';

        UPDATE Bue_Solicitantes_Pendientes
        SET Reintentos = @ReintentosActuales,
            UltimoError = @Error,
            FechaUltimoIntento = GETDATE(),
            ProximoReintento = DATEADD(MINUTE, @MinutosSiguienteIntento, GETDATE()),
            Estatus = @NuevoEstatus
        WHERE Id = @Id;
    END

    -- Si pasó a Atorado, asegurar Backup de Rescate y Alerta
    IF @NuevoEstatus = 'Atorado' AND @JsonDataRef IS NOT NULL
    BEGIN
        INSERT INTO Bue_Buzon_Backup (
            TipoEntidad, IdOrigen, IdBue, Direccion,
            PayloadJson, HashSha256, EstatusSync, Motivo, FechaRegistro, DetalleTecnico
        )
        VALUES (
            @TipoEntidad, @Id, @IdBueRef, 'ENTRANTE',
            @JsonDataRef, 'HASH_REINTENTO_FALLIDO', 'Atorado', 
            'Aislamiento de Registro Atorado tras ' + CAST(@ReintentosActuales AS VARCHAR(10)) + ' intentos', 
            GETDATE(), @Error
        );

        -- Generar notificación para administradores
        DECLARE @MsgNotif NVARCHAR(MAX) = 'Alerta de Sincronización: El registro ' + @TipoEntidad + ' BUE #' + CAST(ISNULL(@IdBueRef, @Id) AS VARCHAR(20)) + ' quedó atorado tras fallar ' + CAST(@ReintentosActuales AS VARCHAR(10)) + ' intentos. Error: ' + LEFT(@Error, 100);
        EXEC sp_Bue_Buzon_CrearNotificacion @Mensaje = @MsgNotif, @Enlace = '/buzon-buet';
    END

    SELECT @ReintentosActuales AS Reintentos, @NuevoEstatus AS Estatus;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ObtenerAtorados', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ObtenerAtorados;
GO
CREATE PROCEDURE sp_Bue_Buzon_ObtenerAtorados
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        'EMPRESA' AS TipoEntidad,
        Id,
        IdBue,
        ISNULL(RazonSocial, RFC) AS Referencia,
        Estatus,
        Reintentos,
        MaxReintentos,
        UltimoError,
        FechaUltimoIntento,
        ProximoReintento,
        FechaRecepcion,
        JsonData
    FROM Bue_Empresas_Pendientes
    WHERE Estatus = 'Atorado' OR (Estatus = 'Pendiente' AND Reintentos > 0)
    
    UNION ALL

    SELECT 
        'VACANTE' AS TipoEntidad,
        Id,
        IdBue,
        Titulo AS Referencia,
        Estatus,
        Reintentos,
        MaxReintentos,
        UltimoError,
        FechaUltimoIntento,
        ProximoReintento,
        FechaRecepcion,
        JsonData
    FROM Bue_Vacantes_Pendientes
    WHERE Estatus = 'Atorado' OR (Estatus = 'Pendiente' AND Reintentos > 0)

    UNION ALL

    SELECT 
        'SOLICITANTE' AS TipoEntidad,
        Id,
        IdBue,
        ISNULL(NombreCompleto, CURP) AS Referencia,
        Estatus,
        Reintentos,
        MaxReintentos,
        UltimoError,
        FechaUltimoIntento,
        ProximoReintento,
        FechaRecepcion,
        JsonData
    FROM Bue_Solicitantes_Pendientes
    WHERE Estatus = 'Atorado' OR (Estatus = 'Pendiente' AND Reintentos > 0)
    
    ORDER BY Reintentos DESC, Id DESC;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ReintentarTodosAtorados', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ReintentarTodosAtorados;
GO
CREATE PROCEDURE sp_Bue_Buzon_ReintentarTodosAtorados
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE Bue_Empresas_Pendientes
    SET Estatus = 'Pendiente',
        Reintentos = 0,
        ProximoReintento = NULL,
        UltimoError = 'Reintento manual/automático programado'
    WHERE Estatus = 'Atorado' OR Reintentos > 0;

    UPDATE Bue_Vacantes_Pendientes
    SET Estatus = 'Pendiente',
        Reintentos = 0,
        ProximoReintento = NULL,
        UltimoError = 'Reintento manual/automático programado'
    WHERE Estatus = 'Atorado' OR Reintentos > 0;

    UPDATE Bue_Solicitantes_Pendientes
    SET Estatus = 'Pendiente',
        Reintentos = 0,
        ProximoReintento = NULL,
        UltimoError = 'Reintento manual/automático programado'
    WHERE Estatus = 'Atorado' OR Reintentos > 0;

    SELECT @@ROWCOUNT AS TotalDesbloqueados;
END
GO

-- =====================================================================================
-- 5. STORED PROCEDURES DE NOTIFICACIONES MULTICANAL
-- =====================================================================================

IF OBJECT_ID('sp_Bue_Buzon_CrearNotificacion', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_CrearNotificacion;
GO
CREATE PROCEDURE sp_Bue_Buzon_CrearNotificacion
    @Mensaje NVARCHAR(MAX),
    @Enlace NVARCHAR(500) = '/buzon-buet',
    @CveUser INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @CveUser IS NOT NULL AND @CveUser > 0
    BEGIN
        INSERT INTO NotificacionConsejero (CveUser, Mensaje, Fecha, Leida, Enlace)
        VALUES (@CveUser, @Mensaje, GETDATE(), 0, @Enlace);
    END
    ELSE
    BEGIN
        -- Insertar a todos los administradores y consejeros activos
        INSERT INTO NotificacionConsejero (CveUser, Mensaje, Fecha, Leida, Enlace)
        SELECT 
            u.CveUser,
            @Mensaje,
            GETDATE(),
            0,
            @Enlace
        FROM Users u
        WHERE u.Activo = 1 
          AND (u.Rol IN ('Administrador', 'Consejero') OR u.tipo = 4);
    END
END
GO

-- =====================================================================================
-- 6. STORED PROCEDURES DE SALUD Y MÉTRICAS GLOBALES DEL BUZÓN
-- =====================================================================================

IF OBJECT_ID('sp_Bue_Buzon_ObtenerEstadisticasSalud', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ObtenerEstadisticasSalud;
GO
CREATE PROCEDURE sp_Bue_Buzon_ObtenerEstadisticasSalud
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @EmpresasPendientes INT = 0;
    DECLARE @VacantesPendientes INT = 0;
    DECLARE @SolicitantesPendientes INT = 0;
    
    DECLARE @EmpresasAtoradas INT = 0;
    DECLARE @VacantesAtoradas INT = 0;
    DECLARE @SolicitantesAtoradas INT = 0;

    DECLARE @TotalBackups INT = 0;

    SELECT @EmpresasPendientes = COUNT(1) FROM Bue_Empresas_Pendientes WHERE Estatus = 'Pendiente';
    SELECT @VacantesPendientes = COUNT(1) FROM Bue_Vacantes_Pendientes WHERE Estatus = 'Pendiente';
    SELECT @SolicitantesPendientes = COUNT(1) FROM Bue_Solicitantes_Pendientes WHERE Estatus = 'Pendiente';

    SELECT @EmpresasAtoradas = COUNT(1) FROM Bue_Empresas_Pendientes WHERE Estatus = 'Atorado';
    SELECT @VacantesAtoradas = COUNT(1) FROM Bue_Vacantes_Pendientes WHERE Estatus = 'Atorado';
    SELECT @SolicitantesAtoradas = COUNT(1) FROM Bue_Solicitantes_Pendientes WHERE Estatus = 'Atorado';

    SELECT @TotalBackups = COUNT(1) FROM Bue_Buzon_Backup;

    DECLARE @TotalAtorados INT = @EmpresasAtoradas + @VacantesAtoradas + @SolicitantesAtoradas;
    DECLARE @TotalPendientes INT = @EmpresasPendientes + @VacantesPendientes + @SolicitantesPendientes;

    DECLARE @EstadoSalud NVARCHAR(50) = 'OPTIMO';
    IF @TotalAtorados > 0 SET @EstadoSalud = 'CRITICO';
    ELSE IF @TotalPendientes > 50 SET @EstadoSalud = 'PRECAUCION';

    SELECT 
        @TotalPendientes AS TotalPendientes,
        @EmpresasPendientes AS EmpresasPendientes,
        @VacantesPendientes AS VacantesPendientes,
        @SolicitantesPendientes AS SolicitantesPendientes,
        @TotalAtorados AS TotalAtorados,
        @EmpresasAtoradas AS EmpresasAtoradas,
        @VacantesAtoradas AS VacantesAtoradas,
        @SolicitantesAtoradas AS SolicitantesAtoradas,
        @TotalBackups AS TotalBackups,
        @EstadoSalud AS EstadoSalud;
END
GO

-- =====================================================================================
-- 7. ACTUALIZACIÓN DE SPS DE LISTADO CON NUEVOS CAMPOS DE REINTENTO Y ERROR
-- =====================================================================================

IF OBJECT_ID('sp_Bue_Buzon_ListarEmpresas', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ListarEmpresas;
GO
CREATE PROCEDURE sp_Bue_Buzon_ListarEmpresas
    @FiltroEstatus NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        Id,
        IdBue,
        RFC,
        RazonSocial,
        JsonData,
        Estatus,
        FechaRecepcion,
        Reintentos,
        MaxReintentos,
        UltimoError,
        ProximoReintento,
        HashIntegridad
    FROM Bue_Empresas_Pendientes
    WHERE (@FiltroEstatus IS NULL AND Estatus IN ('Pendiente', 'Atorado'))
       OR (@FiltroEstatus IS NOT NULL AND Estatus = @FiltroEstatus)
    ORDER BY Id DESC;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ListarVacantes', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ListarVacantes;
GO
CREATE PROCEDURE sp_Bue_Buzon_ListarVacantes
    @FiltroEstatus NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        Id,
        IdBue,
        Titulo,
        IdEmpresaSivilab,
        JsonData,
        Estatus,
        FechaRecepcion,
        Reintentos,
        MaxReintentos,
        UltimoError,
        ProximoReintento,
        HashIntegridad
    FROM Bue_Vacantes_Pendientes
    WHERE (@FiltroEstatus IS NULL AND Estatus IN ('Pendiente', 'Atorado'))
       OR (@FiltroEstatus IS NOT NULL AND Estatus = @FiltroEstatus)
    ORDER BY Id DESC;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ListarSolicitantes', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ListarSolicitantes;
GO
CREATE PROCEDURE sp_Bue_Buzon_ListarSolicitantes
    @FiltroEstatus NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        Id,
        IdBue,
        CURP,
        NombreCompleto,
        JsonData,
        Estatus,
        FechaRecepcion,
        Reintentos,
        MaxReintentos,
        UltimoError,
        ProximoReintento,
        HashIntegridad
    FROM Bue_Solicitantes_Pendientes
    WHERE (@FiltroEstatus IS NULL AND Estatus IN ('Pendiente', 'Atorado'))
       OR (@FiltroEstatus IS NOT NULL AND Estatus = @FiltroEstatus)
    ORDER BY Id DESC;
END
GO

-- =====================================================================================
-- 8. ACTUALIZACIÓN DE SPS DE RECEPCIÓN CON HASH DE INTEGRIDAD Y AUTO-BACKUP
-- =====================================================================================

IF OBJECT_ID('sp_Bue_RecibirEmpresa', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_RecibirEmpresa;
GO
CREATE PROCEDURE sp_Bue_RecibirEmpresa
    @IdBue INT,
    @RFC NVARCHAR(15),
    @RazonSocial NVARCHAR(250),
    @JsonData NVARCHAR(MAX),
    @HashIntegridad VARCHAR(64) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @IdBuzon INT;

    -- Si ya existe con el mismo IdBue en estado Pendiente, actualizamos en lugar de duplicar (Upsert adaptativo)
    SELECT @IdBuzon = Id FROM Bue_Empresas_Pendientes WHERE IdBue = @IdBue AND Estatus = 'Pendiente';

    IF @IdBuzon IS NOT NULL
    BEGIN
        UPDATE Bue_Empresas_Pendientes
        SET RFC = ISNULL(@RFC, RFC),
            RazonSocial = ISNULL(@RazonSocial, RazonSocial),
            JsonData = @JsonData,
            HashIntegridad = @HashIntegridad,
            FechaRecepcion = GETDATE()
        WHERE Id = @IdBuzon;
    END
    ELSE
    BEGIN
        INSERT INTO Bue_Empresas_Pendientes (IdBue, RFC, RazonSocial, JsonData, HashIntegridad, Estatus)
        VALUES (@IdBue, @RFC, @RazonSocial, @JsonData, @HashIntegridad, 'Pendiente');
        
        SET @IdBuzon = SCOPE_IDENTITY();
    END

    -- Auto-Backup Inmediato de Respaldo Inmutable
    INSERT INTO Bue_Buzon_Backup (
        TipoEntidad, IdOrigen, IdBue, Direccion, PayloadJson, HashSha256, EstatusSync, Motivo, FechaRegistro
    )
    VALUES (
        'EMPRESA', @IdBuzon, @IdBue, 'ENTRANTE', @JsonData, ISNULL(@HashIntegridad, 'HASH_INICIAL'), 'Respaldado', 'Auto-Backup Recepción', GETDATE()
    );

    SELECT @IdBuzon AS IdBuzon;
END
GO

IF OBJECT_ID('sp_Bue_RecibirVacante', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_RecibirVacante;
GO
CREATE PROCEDURE sp_Bue_RecibirVacante
    @IdBue INT,
    @Titulo NVARCHAR(250),
    @IdEmpresaSivilab INT,
    @JsonData NVARCHAR(MAX),
    @HashIntegridad VARCHAR(64) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @IdBuzon INT;

    SELECT @IdBuzon = Id FROM Bue_Vacantes_Pendientes WHERE IdBue = @IdBue AND Estatus = 'Pendiente';

    IF @IdBuzon IS NOT NULL
    BEGIN
        UPDATE Bue_Vacantes_Pendientes
        SET Titulo = ISNULL(@Titulo, Titulo),
            IdEmpresaSivilab = ISNULL(@IdEmpresaSivilab, IdEmpresaSivilab),
            JsonData = @JsonData,
            HashIntegridad = @HashIntegridad,
            FechaRecepcion = GETDATE()
        WHERE Id = @IdBuzon;
    END
    ELSE
    BEGIN
        INSERT INTO Bue_Vacantes_Pendientes (IdBue, Titulo, IdEmpresaSivilab, JsonData, HashIntegridad, Estatus)
        VALUES (@IdBue, @Titulo, @IdEmpresaSivilab, @JsonData, @HashIntegridad, 'Pendiente');
        
        SET @IdBuzon = SCOPE_IDENTITY();
    END

    -- Auto-Backup Inmediato de Respaldo Inmutable
    INSERT INTO Bue_Buzon_Backup (
        TipoEntidad, IdOrigen, IdBue, Direccion, PayloadJson, HashSha256, EstatusSync, Motivo, FechaRegistro
    )
    VALUES (
        'VACANTE', @IdBuzon, @IdBue, 'ENTRANTE', @JsonData, ISNULL(@HashIntegridad, 'HASH_INICIAL'), 'Respaldado', 'Auto-Backup Recepción', GETDATE()
    );

    SELECT @IdBuzon AS IdBuzon;
END
GO

IF OBJECT_ID('sp_Bue_RecibirSolicitante', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_RecibirSolicitante;
GO
CREATE PROCEDURE sp_Bue_RecibirSolicitante
    @IdBue INT,
    @CURP NVARCHAR(18),
    @NombreCompleto NVARCHAR(250),
    @JsonData NVARCHAR(MAX),
    @HashIntegridad VARCHAR(64) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @IdBuzon INT;

    SELECT @IdBuzon = Id FROM Bue_Solicitantes_Pendientes WHERE IdBue = @IdBue AND Estatus = 'Pendiente';

    IF @IdBuzon IS NOT NULL
    BEGIN
        UPDATE Bue_Solicitantes_Pendientes
        SET CURP = ISNULL(@CURP, CURP),
            NombreCompleto = ISNULL(@NombreCompleto, NombreCompleto),
            JsonData = @JsonData,
            HashIntegridad = @HashIntegridad,
            FechaRecepcion = GETDATE()
        WHERE Id = @IdBuzon;
    END
    ELSE
    BEGIN
        INSERT INTO Bue_Solicitantes_Pendientes (IdBue, CURP, NombreCompleto, JsonData, HashIntegridad, Estatus)
        VALUES (@IdBue, @CURP, @NombreCompleto, @JsonData, @HashIntegridad, 'Pendiente');
        
        SET @IdBuzon = SCOPE_IDENTITY();
    END

    -- Auto-Backup Inmediato de Respaldo Inmutable
    INSERT INTO Bue_Buzon_Backup (
        TipoEntidad, IdOrigen, IdBue, Direccion, PayloadJson, HashSha256, EstatusSync, Motivo, FechaRegistro
    )
    VALUES (
        'SOLICITANTE', @IdBuzon, @IdBue, 'ENTRANTE', @JsonData, ISNULL(@HashIntegridad, 'HASH_INICIAL'), 'Respaldado', 'Auto-Backup Recepción', GETDATE()
    );

    SELECT @IdBuzon AS IdBuzon;
END
GO
