-- =====================================================================================
-- SPRINT 61: STORED PROCEDURES PARA INCORPORACIÓN DE BUZÓN BUET A SIVILAB
-- =====================================================================================

IF OBJECT_ID('sp_Bue_IncorporarEmpresa', 'P') IS NOT NULL
    DROP PROCEDURE sp_Bue_IncorporarEmpresa;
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

        DECLARE @CveEmpresaExistente INT;
        SELECT TOP 1 @CveEmpresaExistente = CveEmpresa
        FROM CatEmpresa
        WHERE RFC = @RFC;

        IF @CveEmpresaExistente IS NOT NULL
        BEGIN
            UPDATE CatEmpresa
            SET Nombre = COALESCE(NULLIF(@RazonSocial, ''), Nombre),
                PublicarBUE = 1,
                FolioSIISNE = COALESCE(NULLIF(FolioSIISNE, ''), CAST(@IdBue AS NVARCHAR(50)))
            WHERE CveEmpresa = @CveEmpresaExistente;
        END
        ELSE
        BEGIN
            DECLARE @NextId INT;
            SELECT @NextId = ISNULL(MAX(CveEmpresa), 0) + 1 FROM CatEmpresa;

            INSERT INTO CatEmpresa (
                CveEmpresa, Nombre, RFC, PublicarBUE, FolioSIISNE, FechaRegistro
            )
            VALUES (
                @NextId, @RazonSocial, @RFC, 1, CAST(@IdBue AS NVARCHAR(50)), CAST(GETDATE() AS DATE)
            );
            SET @CveEmpresaExistente = @NextId;
        END

        UPDATE Bue_Empresas_Pendientes
        SET Estatus = 'Incorporado'
        WHERE Id = @IdBuzon;

        COMMIT TRANSACTION;

        SELECT @CveEmpresaExistente AS CveEmpresa, @IdBuzon AS IdBuzon, 'Incorporada exitosamente a SIVILAB' AS Mensaje;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrMsg, 16, 1);
    END CATCH
END;
GO

IF OBJECT_ID('sp_Bue_IncorporarVacante', 'P') IS NOT NULL
    DROP PROCEDURE sp_Bue_IncorporarVacante;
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

        -- Extraer campos opcionales del JSON si existen
        DECLARE @Salario DECIMAL(18,2) = 0;
        DECLARE @NoPlazas INT = 1;
        DECLARE @Folio NVARCHAR(50) = CAST(@IdBue AS NVARCHAR(50));

        IF ISJSON(@JsonData) = 1
        BEGIN
            SET @Salario = ISNULL(TRY_CAST(JSON_VALUE(@JsonData, '$.salario') AS DECIMAL(18,2)), 0);
            SET @NoPlazas = ISNULL(TRY_CAST(JSON_VALUE(@JsonData, '$.noPlazas') AS INT), 1);
            SET @Folio = ISNULL(JSON_VALUE(@JsonData, '$.folioSIISNE'), CAST(@IdBue AS NVARCHAR(50)));
        END

        DECLARE @NextVacId INT;
        SELECT @NextVacId = ISNULL(MAX(CveVacante), 0) + 1 FROM Vacantes;

        INSERT INTO Vacantes (
            CveVacante, NoVacante, PuestoOfrecido, Salario, NoPlazas, Estatus, PublicarBUE,
            CveEmpresa, Fecha, FolioSIISNE, PrestacionesLey
        )
        VALUES (
            @NextVacId,
            'VAC-' + CAST(@NextVacId AS NVARCHAR(20)),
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

        SELECT @NextVacId AS CveVacante, @IdBuzon AS IdBuzon, 'Vacante incorporada exitosamente a SIVILAB con Sello Oficial' AS Mensaje;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrMsg, 16, 1);
    END CATCH
END;
GO

IF OBJECT_ID('sp_Bue_IncorporarSolicitante', 'P') IS NOT NULL
    DROP PROCEDURE sp_Bue_IncorporarSolicitante;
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

        DECLARE @CveSolExistente INT;
        SELECT TOP 1 @CveSolExistente = CveSolicitante
        FROM Solicitante
        WHERE Curp = @CURP;

        IF @CveSolExistente IS NOT NULL
        BEGIN
            UPDATE Solicitante
            SET PublicarBUE = 1,
                FolioSIISNE = COALESCE(NULLIF(FolioSIISNE, ''), CAST(@IdBue AS NVARCHAR(50))),
                Estatus = 'A'
            WHERE CveSolicitante = @CveSolExistente;
        END
        ELSE
        BEGIN
            DECLARE @NextSolId INT;
            SELECT @NextSolId = ISNULL(MAX(CveSolicitante), 0) + 1 FROM Solicitante;

            -- Separar Nombre y Apellidos de manera segura
            DECLARE @Nombre NVARCHAR(100) = @NombreCompleto;
            DECLARE @Paterno NVARCHAR(100) = '';
            DECLARE @Materno NVARCHAR(100) = '';

            IF ISJSON(@JsonData) = 1
            BEGIN
                SET @Nombre = ISNULL(JSON_VALUE(@JsonData, '$.nombre'), @NombreCompleto);
                SET @Paterno = ISNULL(JSON_VALUE(@JsonData, '$.paterno'), '');
                SET @Materno = ISNULL(JSON_VALUE(@JsonData, '$.materno'), '');
            END

            INSERT INTO Solicitante (
                CveSolicitante, Curp, Nombre, Paterno, Materno, Estatus, PublicarBUE,
                FolioSIISNE, Fecha_Alta
            )
            VALUES (
                @NextSolId, @CURP, @Nombre, @Paterno, @Materno, 'A', 1,
                CAST(@IdBue AS NVARCHAR(50)), CAST(GETDATE() AS DATE)
            );

            SET @CveSolExistente = @NextSolId;
        END

        UPDATE Bue_Solicitantes_Pendientes
        SET Estatus = 'Incorporado'
        WHERE Id = @IdBuzon;

        COMMIT TRANSACTION;

        SELECT @CveSolExistente AS CveSolicitante, @IdBuzon AS IdBuzon, 'Solicitante incorporado exitosamente a SIVILAB para BUET' AS Mensaje;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrMsg, 16, 1);
    END CATCH
END;
GO

IF OBJECT_ID('sp_Bue_Buzon_ListarTodosPendientes', 'P') IS NOT NULL
    DROP PROCEDURE sp_Bue_Buzon_ListarTodosPendientes;
GO

CREATE PROCEDURE sp_Bue_Buzon_ListarTodosPendientes
AS
BEGIN
    SET NOCOUNT ON;

    -- Empresas pendientes
    SELECT 
        'EMPRESA' AS TipoEntidad,
        Id,
        IdBue,
        COALESCE(RFC, '') AS ClavePrincipal,
        COALESCE(RazonSocial, '') AS Titulo,
        JsonData,
        FechaRecepcion,
        Estatus
    FROM Bue_Empresas_Pendientes
    WHERE Estatus IN ('Pendiente', 'ENTRANTE_BUET')

    UNION ALL

    -- Vacantes pendientes
    SELECT 
        'VACANTE' AS TipoEntidad,
        Id,
        IdBue,
        CAST(COALESCE(IdEmpresaSivilab, 0) AS NVARCHAR(50)) AS ClavePrincipal,
        COALESCE(Titulo, '') AS Titulo,
        JsonData,
        FechaRecepcion,
        Estatus
    FROM Bue_Vacantes_Pendientes
    WHERE Estatus IN ('Pendiente', 'ENTRANTE_BUET')

    UNION ALL

    -- Solicitantes pendientes
    SELECT 
        'SOLICITANTE' AS TipoEntidad,
        Id,
        IdBue,
        COALESCE(CURP, '') AS ClavePrincipal,
        COALESCE(NombreCompleto, '') AS Titulo,
        JsonData,
        FechaRecepcion,
        Estatus
    FROM Bue_Solicitantes_Pendientes
    WHERE Estatus IN ('Pendiente', 'ENTRANTE_BUET')

    ORDER BY FechaRecepcion DESC;
END;
GO
