-- =====================================================================================
-- SPRINT 67: VINCULACIÓN BUET CON IDENTIFICADORES GUID ÚNICOS
-- NoVacante (Vacantes), NoEmpresa (CatEmpresa), NoCandidato (Solicitante)
-- =====================================================================================
USE [dbempleos];
GO

-- 1. VACANTES: Ampliar NoVacante a VARCHAR(50), asignar GUID a existentes, Default y UNIQUE INDEX
PRINT '1. Configurando NoVacante como GUID único en Vacantes...';

IF EXISTS (
    SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'NoVacante' AND CHARACTER_MAXIMUM_LENGTH < 50
)
BEGIN
    ALTER TABLE [dbo].[Vacantes] ALTER COLUMN [NoVacante] VARCHAR(50) NULL;
    PRINT '  - Columna NoVacante ampliada a VARCHAR(50).';
END;
GO

-- Asignar GUID a vacantes que no tengan o que tengan formato anterior
UPDATE [dbo].[Vacantes]
SET [NoVacante] = LOWER(NEWID())
WHERE [NoVacante] IS NULL 
   OR LTRIM(RTRIM([NoVacante])) = '' 
   OR LEN([NoVacante]) < 32;
PRINT '  - Registros de Vacantes actualizados con GUID único.';
GO

-- Default constraint en Vacantes.NoVacante
IF NOT EXISTS (SELECT * FROM sys.default_constraints WHERE name = 'DF_Vacantes_NoVacante')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD CONSTRAINT [DF_Vacantes_NoVacante] DEFAULT (LOWER(NEWID())) FOR [NoVacante];
    PRINT '  - Constraint DEFAULT (LOWER(NEWID())) creado en Vacantes.NoVacante.';
END;
GO

-- Índice Único en Vacantes.NoVacante
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'UQ_Vacantes_NoVacante' AND object_id = OBJECT_ID('Vacantes'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UQ_Vacantes_NoVacante] 
    ON [dbo].[Vacantes]([NoVacante]) 
    WHERE [NoVacante] IS NOT NULL;
    PRINT '  - Índice único UQ_Vacantes_NoVacante creado.';
END;
GO

-- 2. EMPRESAS: Agregar NoEmpresa VARCHAR(50), asignar GUID a existentes, Default y UNIQUE INDEX
PRINT '2. Configurando NoEmpresa como GUID único en CatEmpresa...';

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[CatEmpresa]') AND name = 'NoEmpresa')
BEGIN
    ALTER TABLE [dbo].[CatEmpresa] ADD [NoEmpresa] VARCHAR(50) NULL;
    PRINT '  - Columna NoEmpresa agregada a CatEmpresa.';
END;
GO

UPDATE [dbo].[CatEmpresa]
SET [NoEmpresa] = LOWER(NEWID())
WHERE [NoEmpresa] IS NULL 
   OR LTRIM(RTRIM([NoEmpresa])) = ''
   OR LEN([NoEmpresa]) < 32;
PRINT '  - Registros de CatEmpresa actualizados con GUID único.';
GO

IF NOT EXISTS (SELECT * FROM sys.default_constraints WHERE name = 'DF_CatEmpresa_NoEmpresa')
BEGIN
    ALTER TABLE [dbo].[CatEmpresa] ADD CONSTRAINT [DF_CatEmpresa_NoEmpresa] DEFAULT (LOWER(NEWID())) FOR [NoEmpresa];
    PRINT '  - Constraint DEFAULT (LOWER(NEWID())) creado en CatEmpresa.NoEmpresa.';
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'UQ_CatEmpresa_NoEmpresa' AND object_id = OBJECT_ID('CatEmpresa'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UQ_CatEmpresa_NoEmpresa] 
    ON [dbo].[CatEmpresa]([NoEmpresa]) 
    WHERE [NoEmpresa] IS NOT NULL;
    PRINT '  - Índice único UQ_CatEmpresa_NoEmpresa creado.';
END;
GO

-- 3. CANDIDATOS: Agregar NoCandidato VARCHAR(50), asignar GUID a existentes, Default y UNIQUE INDEX
PRINT '3. Configurando NoCandidato como GUID único en Solicitante...';

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Solicitante]') AND name = 'NoCandidato')
BEGIN
    ALTER TABLE [dbo].[Solicitante] ADD [NoCandidato] VARCHAR(50) NULL;
    PRINT '  - Columna NoCandidato agregada a Solicitante.';
END;
GO

UPDATE [dbo].[Solicitante]
SET [NoCandidato] = LOWER(NEWID())
WHERE [NoCandidato] IS NULL 
   OR LTRIM(RTRIM([NoCandidato])) = ''
   OR LEN([NoCandidato]) < 32;
PRINT '  - Registros de Solicitante actualizados con GUID único.';
GO

IF NOT EXISTS (SELECT * FROM sys.default_constraints WHERE name = 'DF_Solicitante_NoCandidato')
BEGIN
    ALTER TABLE [dbo].[Solicitante] ADD CONSTRAINT [DF_Solicitante_NoCandidato] DEFAULT (LOWER(NEWID())) FOR [NoCandidato];
    PRINT '  - Constraint DEFAULT (LOWER(NEWID())) creado en Solicitante.NoCandidato.';
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'UQ_Solicitante_NoCandidato' AND object_id = OBJECT_ID('Solicitante'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UQ_Solicitante_NoCandidato] 
    ON [dbo].[Solicitante]([NoCandidato]) 
    WHERE [NoCandidato] IS NOT NULL;
    PRINT '  - Índice único UQ_Solicitante_NoCandidato creado.';
END;
GO

-- 4. ACTUALIZACIÓN DE STORED PROCEDURES DE INCORPORACIÓN BUET
PRINT '4. Actualizando Stored Procedures de incorporación BUET...';

IF OBJECT_ID('sp_Bue_IncorporarEmpresa', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_IncorporarEmpresa;
GO

CREATE PROCEDURE sp_Bue_IncorporarEmpresa
    @IdBuzon INT,
    @Usuario NVARCHAR(100) = 'SISTEMA_BUET'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @IdBue INT, @RFC NVARCHAR(15), @RazonSocial NVARCHAR(250), @JsonData NVARCHAR(MAX);
        SELECT @IdBue = IdBue, @RFC = RFC, @RazonSocial = RazonSocial, @JsonData = JsonData
        FROM Bue_Empresas_Pendientes
        WHERE Id = @IdBuzon;

        IF @IdBuzon IS NULL OR @RFC IS NULL
        BEGIN
            RAISERROR('Registro de empresa en buzón no encontrado.', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END;

        DECLARE @NoEmpresaGuid VARCHAR(50) = NULL;
        IF ISJSON(@JsonData) = 1
        BEGIN
            SET @NoEmpresaGuid = COALESCE(
                NULLIF(JSON_VALUE(@JsonData, '$.noEmpresa'), ''),
                NULLIF(JSON_VALUE(@JsonData, '$.guid'), '')
            );
        END;
        IF @NoEmpresaGuid IS NULL SET @NoEmpresaGuid = LOWER(NEWID());

        DECLARE @CveEmpresaExistente INT;
        SELECT TOP 1 @CveEmpresaExistente = CveEmpresa
        FROM CatEmpresa
        WHERE RFC = @RFC;

        IF @CveEmpresaExistente IS NOT NULL
        BEGIN
            UPDATE CatEmpresa
            SET Nombre = COALESCE(NULLIF(@RazonSocial, ''), Nombre),
                PublicarBUE = 1,
                FolioSIISNE = COALESCE(NULLIF(FolioSIISNE, ''), CAST(@IdBue AS NVARCHAR(50))),
                NoEmpresa = COALESCE(NoEmpresa, @NoEmpresaGuid)
            WHERE CveEmpresa = @CveEmpresaExistente;
        END
        ELSE
        BEGIN
            DECLARE @NextId INT;
            SELECT @NextId = ISNULL(MAX(CveEmpresa), 0) + 1 FROM CatEmpresa;

            INSERT INTO CatEmpresa (
                CveEmpresa, Nombre, RFC, PublicarBUE, FolioSIISNE, NoEmpresa, FechaRegistro
            )
            VALUES (
                @NextId, @RazonSocial, @RFC, 1, CAST(@IdBue AS NVARCHAR(50)), @NoEmpresaGuid, CAST(GETDATE() AS DATE)
            );
            SET @CveEmpresaExistente = @NextId;
        END

        UPDATE Bue_Empresas_Pendientes
        SET Estatus = 'Incorporado'
        WHERE Id = @IdBuzon;

        COMMIT TRANSACTION;

        SELECT @CveEmpresaExistente AS CveEmpresa, @IdBuzon AS IdBuzon, @NoEmpresaGuid AS NoEmpresa, 'Empresa incorporada exitosamente con GUID BUET' AS Mensaje;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrMsg, 16, 1);
    END CATCH
END;
GO

IF OBJECT_ID('sp_Bue_IncorporarVacante', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_IncorporarVacante;
GO

CREATE PROCEDURE sp_Bue_IncorporarVacante
    @IdBuzon INT,
    @Usuario NVARCHAR(100) = 'SISTEMA_BUET'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @IdBue INT, @Titulo NVARCHAR(250), @IdEmpresaSivilab INT, @JsonData NVARCHAR(MAX);
        SELECT @IdBue = IdBue, @Titulo = Titulo, @IdEmpresaSivilab = IdEmpresaSivilab, @JsonData = JsonData
        FROM Bue_Vacantes_Pendientes
        WHERE Id = @IdBuzon;

        IF @IdBuzon IS NULL
        BEGIN
            RAISERROR('Registro de vacante en buzón no encontrado.', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END;

        DECLARE @Salario DECIMAL(18,2) = 0;
        DECLARE @NoPlazas INT = 1;
        DECLARE @Folio NVARCHAR(50) = CAST(@IdBue AS NVARCHAR(50));
        DECLARE @NoVacanteGuid VARCHAR(50) = NULL;

        IF ISJSON(@JsonData) = 1
        BEGIN
            SET @Salario = ISNULL(TRY_CAST(JSON_VALUE(@JsonData, '$.salario') AS DECIMAL(18,2)), 0);
            SET @NoPlazas = ISNULL(TRY_CAST(JSON_VALUE(@JsonData, '$.noPlazas') AS INT), 1);
            SET @Folio = ISNULL(JSON_VALUE(@JsonData, '$.folioSIISNE'), CAST(@IdBue AS NVARCHAR(50)));
            SET @NoVacanteGuid = COALESCE(
                NULLIF(JSON_VALUE(@JsonData, '$.noVacante'), ''),
                NULLIF(JSON_VALUE(@JsonData, '$.guid'), '')
            );
        END;
        IF @NoVacanteGuid IS NULL SET @NoVacanteGuid = LOWER(NEWID());

        DECLARE @NextVacId INT;
        SELECT @NextVacId = ISNULL(MAX(CveVacante), 0) + 1 FROM Vacantes;

        INSERT INTO Vacantes (
            CveVacante, NoVacante, PuestoOfrecido, Salario, NoPlazas, Estatus, PublicarBUE,
            CveEmpresa, Fecha, FolioSIISNE, PrestacionesLey
        )
        VALUES (
            @NextVacId,
            @NoVacanteGuid,
            COALESCE(@Titulo, 'OFERTA BUET'),
            @Salario,
            @NoPlazas,
            8, -- Verificada BUET
            1, -- PublicarBUE
            @IdEmpresaSivilab,
            GETDATE(),
            @Folio,
            1  -- Prestaciones de Ley
        );

        UPDATE Bue_Vacantes_Pendientes
        SET Estatus = 'Incorporado'
        WHERE Id = @IdBuzon;

        COMMIT TRANSACTION;

        SELECT @NextVacId AS CveVacante, @IdBuzon AS IdBuzon, @NoVacanteGuid AS NoVacante, 'Vacante incorporada exitosamente a SIVILAB con GUID BUET' AS Mensaje;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrMsg, 16, 1);
    END CATCH
END;
GO

IF OBJECT_ID('sp_Bue_IncorporarSolicitante', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_IncorporarSolicitante;
GO

CREATE PROCEDURE sp_Bue_IncorporarSolicitante
    @IdBuzon INT,
    @Usuario NVARCHAR(100) = 'SISTEMA_BUET'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @IdBue INT, @CURP NVARCHAR(18), @NombreCompleto NVARCHAR(250), @JsonData NVARCHAR(MAX);
        SELECT @IdBue = IdBue, @CURP = CURP, @NombreCompleto = NombreCompleto, @JsonData = JsonData
        FROM Bue_Solicitantes_Pendientes
        WHERE Id = @IdBuzon;

        IF @IdBuzon IS NULL OR @CURP IS NULL
        BEGIN
            RAISERROR('Registro de solicitante en buzón no encontrado.', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END;

        DECLARE @NoCandidatoGuid VARCHAR(50) = NULL;
        DECLARE @Nombre NVARCHAR(100) = @NombreCompleto;
        DECLARE @Paterno NVARCHAR(100) = '';
        DECLARE @Materno NVARCHAR(100) = '';

        IF ISJSON(@JsonData) = 1
        BEGIN
            SET @Nombre = ISNULL(JSON_VALUE(@JsonData, '$.nombre'), @NombreCompleto);
            SET @Paterno = ISNULL(JSON_VALUE(@JsonData, '$.paterno'), '');
            SET @Materno = ISNULL(JSON_VALUE(@JsonData, '$.materno'), '');
            SET @NoCandidatoGuid = COALESCE(
                NULLIF(JSON_VALUE(@JsonData, '$.noCandidato'), ''),
                NULLIF(JSON_VALUE(@JsonData, '$.guid'), '')
            );
        END;
        IF @NoCandidatoGuid IS NULL SET @NoCandidatoGuid = LOWER(NEWID());

        DECLARE @CveSolExistente INT;
        SELECT TOP 1 @CveSolExistente = CveSolicitante
        FROM Solicitante
        WHERE Curp = @CURP;

        IF @CveSolExistente IS NOT NULL
        BEGIN
            UPDATE Solicitante
            SET PublicarBUE = 1,
                FolioSIISNE = COALESCE(NULLIF(FolioSIISNE, ''), CAST(@IdBue AS NVARCHAR(50))),
                NoCandidato = COALESCE(NoCandidato, @NoCandidatoGuid),
                Estatus = 'A'
            WHERE CveSolicitante = @CveSolExistente;
        END
        ELSE
        BEGIN
            DECLARE @NextSolId INT;
            SELECT @NextSolId = ISNULL(MAX(CveSolicitante), 0) + 1 FROM Solicitante;

            INSERT INTO Solicitante (
                CveSolicitante, Curp, Paterno, Materno, Nombre, PublicarBUE, FolioSIISNE, NoCandidato, Fecha_Alta, Estatus
            )
            VALUES (
                @NextSolId, @CURP, @Paterno, @Materno, @Nombre, 1, CAST(@IdBue AS NVARCHAR(50)), @NoCandidatoGuid, CAST(GETDATE() AS DATE), 'A'
            );
            SET @CveSolExistente = @NextSolId;
        END

        UPDATE Bue_Solicitantes_Pendientes
        SET Estatus = 'Incorporado'
        WHERE Id = @IdBuzon;

        COMMIT TRANSACTION;

        SELECT @CveSolExistente AS CveSolicitante, @IdBuzon AS IdBuzon, @NoCandidatoGuid AS NoCandidato, 'Candidato incorporado exitosamente a SIVILAB con GUID BUET' AS Mensaje;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrMsg, 16, 1);
    END CATCH
END;
GO

-- 5. ACTUALIZAR sp_InsertSolicitantePreRegistro PARA INCLUIR NoCandidato
IF OBJECT_ID('sp_InsertSolicitantePreRegistro', 'P') IS NOT NULL DROP PROCEDURE sp_InsertSolicitantePreRegistro;
GO

CREATE PROCEDURE [dbo].[sp_InsertSolicitantePreRegistro]
    @Curp NVARCHAR(18) = NULL,
    @Paterno NVARCHAR(50) = NULL,
    @Materno NVARCHAR(50) = NULL,
    @Nombre NVARCHAR(50),
    @CveNacionalidad DECIMAL(10,0) = NULL,
    @CvePaisOrigen INT = NULL,
    @CveSituacionMigratoria INT = NULL,
    @Fechanac DATETIME = NULL,
    @Rfc NVARCHAR(13) = NULL,
    @CveSexo DECIMAL(10,0) = NULL,
    @CveEscolaridad DECIMAL(10,0) = NULL,
    @Email NVARCHAR(100) = NULL,
    @Telefono NVARCHAR(20) = NULL,
    @Folio NVARCHAR(50) = NULL,
    @NoCandidato NVARCHAR(50) = NULL,
    @NewId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @GeneratedId INT;
    DECLARE @GuidToUse VARCHAR(50) = COALESCE(NULLIF(@NoCandidato, ''), LOWER(NEWID()));
    
    -- Verificar si CveSolicitante es IDENTITY
    IF COLUMNPROPERTY(OBJECT_ID('Solicitante'), 'CveSolicitante', 'IsIdentity') = 1
    BEGIN
        INSERT INTO Solicitante (
            Curp, Paterno, Materno, Nombre, CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, 
            Fechanac, Rfc, CveSexo, CveEscolaridad, Email, Telefono, Folio, NoCandidato, Fecha_Alta, Estatus
        )
        VALUES (
            @Curp, @Paterno, @Materno, @Nombre, @CveNacionalidad, @CvePaisOrigen, @CveSituacionMigratoria,
            @Fechanac, @Rfc, @CveSexo, @CveEscolaridad, @Email, @Telefono, @Folio, @GuidToUse, GETDATE(), '1'
        );
        SET @GeneratedId = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        SELECT @GeneratedId = ISNULL(MAX(CveSolicitante), 0) + 1 FROM Solicitante;
        
        INSERT INTO Solicitante (
            CveSolicitante, Curp, Paterno, Materno, Nombre, CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, 
            Fechanac, Rfc, CveSexo, CveEscolaridad, Email, Telefono, Folio, NoCandidato, Fecha_Alta, Estatus
        )
        VALUES (
            @GeneratedId, @Curp, @Paterno, @Materno, @Nombre, @CveNacionalidad, @CvePaisOrigen, @CveSituacionMigratoria,
            @Fechanac, @Rfc, @CveSexo, @CveEscolaridad, @Email, @Telefono, @Folio, @GuidToUse, GETDATE(), '1'
        );
    END
    
    SET @NewId = @GeneratedId;
    SELECT @NewId AS NewId;
END;
GO

PRINT 'Sprint 67 completado exitosamente.';
GO
