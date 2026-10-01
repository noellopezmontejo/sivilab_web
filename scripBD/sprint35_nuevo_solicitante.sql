USE [dbempleos]
GO

IF OBJECT_ID('sp_InsertSolicitantePreRegistro', 'P') IS NOT NULL
    DROP PROCEDURE sp_InsertSolicitantePreRegistro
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
    @NewId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @GeneratedId INT;
    
    -- Verificar si CveSolicitante es IDENTITY
    IF COLUMNPROPERTY(OBJECT_ID('Solicitante'), 'CveSolicitante', 'IsIdentity') = 1
    BEGIN
        INSERT INTO Solicitante (
            Curp, Paterno, Materno, Nombre, CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, 
            Fechanac, Rfc, CveSexo, CveEscolaridad, Email, Telefono, Folio, Fecha_Alta, Estatus
        )
        VALUES (
            @Curp, @Paterno, @Materno, @Nombre, @CveNacionalidad, @CvePaisOrigen, @CveSituacionMigratoria,
            @Fechanac, @Rfc, @CveSexo, @CveEscolaridad, @Email, @Telefono, @Folio, GETDATE(), '1'
        );
        SET @GeneratedId = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        -- Calcular MAX + 1 si no es IDENTITY
        SELECT @GeneratedId = ISNULL(MAX(CveSolicitante), 0) + 1 FROM Solicitante;
        
        INSERT INTO Solicitante (
            CveSolicitante, Curp, Paterno, Materno, Nombre, CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, 
            Fechanac, Rfc, CveSexo, CveEscolaridad, Email, Telefono, Folio, Fecha_Alta, Estatus
        )
        VALUES (
            @GeneratedId, @Curp, @Paterno, @Materno, @Nombre, @CveNacionalidad, @CvePaisOrigen, @CveSituacionMigratoria,
            @Fechanac, @Rfc, @CveSexo, @CveEscolaridad, @Email, @Telefono, @Folio, GETDATE(), '1'
        );
    END
    
    SET @NewId = @GeneratedId;
    SELECT @NewId AS NewId;
END
GO
