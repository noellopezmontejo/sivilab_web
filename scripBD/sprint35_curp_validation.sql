USE [dbempleos]
GO

IF OBJECT_ID('sp_GetSolicitanteByCurp', 'P') IS NOT NULL
    DROP PROCEDURE sp_GetSolicitanteByCurp
GO

CREATE PROCEDURE [dbo].[sp_GetSolicitanteByCurp]
    @Curp NVARCHAR(18)
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT TOP 1 
        CveSolicitante, Curp, Paterno, Materno, Nombre, 
        CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, 
        Fechanac, Rfc, CveSexo, CveEscolaridad, Email, Telefono
    FROM Solicitante
    WHERE Curp = @Curp
    ORDER BY CveSolicitante DESC; -- En caso de duplicados, traer el más reciente
END
GO

IF OBJECT_ID('sp_UpdateSolicitantePreRegistro', 'P') IS NOT NULL
    DROP PROCEDURE sp_UpdateSolicitantePreRegistro
GO

CREATE PROCEDURE [dbo].[sp_UpdateSolicitantePreRegistro]
    @CveSolicitante INT,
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
    @Telefono NVARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    UPDATE Solicitante
    SET 
        Curp = ISNULL(@Curp, Curp),
        Paterno = @Paterno,
        Materno = @Materno,
        Nombre = @Nombre,
        CveNacionalidad = @CveNacionalidad,
        CvePaisOrigen = @CvePaisOrigen,
        CveSituacionMigratoria = @CveSituacionMigratoria,
        Fechanac = @Fechanac,
        Rfc = @Rfc,
        CveSexo = @CveSexo,
        CveEscolaridad = @CveEscolaridad,
        Email = @Email,
        Telefono = @Telefono
    WHERE CveSolicitante = @CveSolicitante;
    
    SELECT @CveSolicitante AS NewId;
END
GO
