IF OBJECT_ID('sp_Psicometria_Eliminar', 'P') IS NOT NULL DROP PROCEDURE sp_Psicometria_Eliminar;
IF OBJECT_ID('sp_Psicometria_ConsultarPorTipo', 'P') IS NOT NULL DROP PROCEDURE sp_Psicometria_ConsultarPorTipo;
IF OBJECT_ID('sp_Psicometria_ConsultarTodo', 'P') IS NOT NULL DROP PROCEDURE sp_Psicometria_ConsultarTodo;
IF OBJECT_ID('sp_Psicometria_Guardar', 'P') IS NOT NULL DROP PROCEDURE sp_Psicometria_Guardar;

IF OBJECT_ID('BuscadorPsicometria', 'U') IS NOT NULL DROP TABLE BuscadorPsicometria;

CREATE TABLE BuscadorPsicometria (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    CveSolicitante INT NOT NULL,
    TipoPrueba VARCHAR(50) NOT NULL, -- TERMAN, ZAVIC, LIFO, VALPAR
    FechaAplicacion DATETIME NOT NULL DEFAULT GETDATE(),
    Coeficiente VARCHAR(50) NULL,
    RangoResultado VARCHAR(255) NULL,
    InterpretacionProfesional NVARCHAR(MAX) NULL,
    DocumentoUrl VARCHAR(500) NULL,
    DocumentoNombre VARCHAR(255) NULL,
    EvaluadorUser VARCHAR(100) NULL,
    FechaRegistro DATETIME NOT NULL DEFAULT GETDATE(),
    PuntajesJson NVARCHAR(MAX) NULL
);
GO

-- CREATE UNIQUE INDEX TO PREVENT DUPLICATES OF SAME TEST FOR A SEEKER
CREATE UNIQUE NONCLUSTERED INDEX UQ_BuscadorPsicometria_Solicitante_Tipo 
ON BuscadorPsicometria(CveSolicitante, TipoPrueba);
GO

CREATE PROCEDURE sp_Psicometria_Guardar
    @CveSolicitante INT,
    @TipoPrueba VARCHAR(50),
    @FechaAplicacion DATETIME = NULL,
    @Coeficiente VARCHAR(50) = NULL,
    @RangoResultado VARCHAR(255) = NULL,
    @InterpretacionProfesional NVARCHAR(MAX) = NULL,
    @DocumentoUrl VARCHAR(500) = NULL,
    @DocumentoNombre VARCHAR(255) = NULL,
    @EvaluadorUser VARCHAR(100) = NULL,
    @PuntajesJson NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    IF @FechaAplicacion IS NULL SET @FechaAplicacion = GETDATE();

    IF EXISTS (SELECT 1 FROM BuscadorPsicometria WHERE CveSolicitante = @CveSolicitante AND TipoPrueba = @TipoPrueba)
    BEGIN
        UPDATE BuscadorPsicometria
        SET FechaAplicacion = @FechaAplicacion,
            Coeficiente = COALESCE(@Coeficiente, Coeficiente),
            RangoResultado = COALESCE(@RangoResultado, RangoResultado),
            InterpretacionProfesional = COALESCE(@InterpretacionProfesional, InterpretacionProfesional),
            DocumentoUrl = COALESCE(@DocumentoUrl, DocumentoUrl),
            DocumentoNombre = COALESCE(@DocumentoNombre, DocumentoNombre),
            EvaluadorUser = COALESCE(@EvaluadorUser, EvaluadorUser),
            PuntajesJson = COALESCE(@PuntajesJson, PuntajesJson)
        WHERE CveSolicitante = @CveSolicitante AND TipoPrueba = @TipoPrueba;
    END
    ELSE
    BEGIN
        INSERT INTO BuscadorPsicometria (
            CveSolicitante, TipoPrueba, FechaAplicacion, Coeficiente, RangoResultado,
            InterpretacionProfesional, DocumentoUrl, DocumentoNombre, EvaluadorUser, PuntajesJson
        ) VALUES (
            @CveSolicitante, @TipoPrueba, @FechaAplicacion, @Coeficiente, @RangoResultado,
            @InterpretacionProfesional, @DocumentoUrl, @DocumentoNombre, @EvaluadorUser, @PuntajesJson
        );
    END
END
GO

CREATE PROCEDURE sp_Psicometria_ConsultarTodo
    @CveSolicitante INT
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT 
        Id,
        CveSolicitante,
        TipoPrueba,
        FechaAplicacion,
        Coeficiente,
        RangoResultado,
        InterpretacionProfesional,
        DocumentoUrl,
        DocumentoNombre,
        EvaluadorUser,
        FechaRegistro,
        PuntajesJson as PuntajesJsonRaw
    FROM BuscadorPsicometria
    WHERE CveSolicitante = @CveSolicitante
    ORDER BY FechaAplicacion DESC;
END
GO

CREATE PROCEDURE sp_Psicometria_ConsultarPorTipo
    @CveSolicitante INT,
    @TipoPrueba VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT TOP 1
        Id,
        CveSolicitante,
        TipoPrueba,
        FechaAplicacion,
        Coeficiente,
        RangoResultado,
        InterpretacionProfesional,
        DocumentoUrl,
        DocumentoNombre,
        EvaluadorUser,
        FechaRegistro,
        PuntajesJson as PuntajesJsonRaw
    FROM BuscadorPsicometria
    WHERE CveSolicitante = @CveSolicitante AND TipoPrueba = @TipoPrueba;
END
GO

CREATE PROCEDURE sp_Psicometria_Eliminar
    @CveSolicitante INT,
    @TipoPrueba VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM BuscadorPsicometria WHERE CveSolicitante = @CveSolicitante AND TipoPrueba = @TipoPrueba;
END
GO
