-- =====================================================================================
-- SPRINT 69: DIFUSIÓN PÚBLICA DE OFERTAS MEDIANTE CÓDIGO QR Y FORMULARIO DE POSTULACIÓN
-- Sistema SIVILAB - Servicio Nacional de Empleo (SNE) Chiapas
-- =====================================================================================
USE [dbempleos];
GO

PRINT 'Iniciando Sprint 69: Módulo de Ofertas Públicas con Código QR y Postulaciones...';
GO

-- 1. CREACIÓN DE TABLA: PostulacionesPublicas
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[PostulacionesPublicas]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[PostulacionesPublicas](
        [IdPostulacion] INT IDENTITY(1,1) NOT NULL,
        [FolioPostulacion] VARCHAR(30) NOT NULL,
        [CveVacante] INT NOT NULL,
        [NoVacante] VARCHAR(50) NULL,
        [Nombre] NVARCHAR(100) NOT NULL,
        [Paterno] NVARCHAR(100) NOT NULL,
        [Materno] NVARCHAR(100) NULL,
        [Curp] VARCHAR(18) NULL,
        [Telefono] VARCHAR(25) NOT NULL,
        [Email] NVARCHAR(150) NULL,
        [Municipio] NVARCHAR(150) NULL,
        [Escolaridad] NVARCHAR(100) NULL,
        [Experiencia] NVARCHAR(MAX) NULL,
        [CvUrl] NVARCHAR(500) NULL,
        [CvNombreOriginal] NVARCHAR(250) NULL,
        [FechaRegistro] DATETIME NOT NULL DEFAULT GETDATE(),
        [Estatus] NVARCHAR(50) NOT NULL DEFAULT 'Pendiente Contacto SNE',
        [ObservacionesSNE] NVARCHAR(MAX) NULL,
        [AtendidoPor] NVARCHAR(150) NULL,
        [FechaAtencion] DATETIME NULL,
        [IdBuscadorConvertido] INT NULL,
        CONSTRAINT [PK_PostulacionesPublicas] PRIMARY KEY CLUSTERED ([IdPostulacion] ASC)
    );

    CREATE UNIQUE NONCLUSTERED INDEX [UQ_PostulacionesPublicas_Folio] 
    ON [dbo].[PostulacionesPublicas]([FolioPostulacion]);

    CREATE NONCLUSTERED INDEX [IX_PostulacionesPublicas_CveVacante] 
    ON [dbo].[PostulacionesPublicas]([CveVacante]);

    CREATE NONCLUSTERED INDEX [IX_PostulacionesPublicas_NoVacante] 
    ON [dbo].[PostulacionesPublicas]([NoVacante]);

    PRINT '  - Tabla PostulacionesPublicas creada exitosamente con índices.';
END
ELSE
BEGIN
    PRINT '  - Tabla PostulacionesPublicas ya existe.';
END
GO

-- 2. STORED PROCEDURE: sp_Public_GetVacantePorIdentificador
-- Devuelve los datos públicos e institucionales de la vacante para el portal/QR
CREATE OR ALTER PROCEDURE [dbo].[sp_Public_GetVacantePorIdentificador]
    @Identificador VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;

    SET @Identificador = LTRIM(RTRIM(@Identificador));

    DECLARE @CveVacante INT = NULL;
    DECLARE @CleanId VARCHAR(50) = @Identificador;

    -- Quitar prefijos comunes si existen (e.g. 'VAC-116865', 'VAC116865', 'V116865')
    IF UPPER(@CleanId) LIKE 'VAC-%'
        SET @CleanId = SUBSTRING(@CleanId, 5, 45);
    ELSE IF UPPER(@CleanId) LIKE 'VAC%'
        SET @CleanId = SUBSTRING(@CleanId, 4, 45);
    ELSE IF UPPER(@CleanId) LIKE 'V[0-9]%'
        SET @CleanId = SUBSTRING(@CleanId, 2, 45);

    -- Si el identificador limpio es numérico, extraer CveVacante
    IF ISNUMERIC(@CleanId) = 1 AND CHARINDEX('-', @CleanId) = 0
    BEGIN
        SET @CveVacante = TRY_CAST(@CleanId AS INT);
    END
    ELSE IF ISNUMERIC(@Identificador) = 1 AND CHARINDEX('-', @Identificador) = 0
    BEGIN
        SET @CveVacante = TRY_CAST(@Identificador AS INT);
    END

    SELECT TOP 1
        v.CveVacante,
        v.NoVacante,
        v.PuestoOfrecido,
        ISNULL(v.NoPlazas, 1) AS NoPlazas,
        ISNULL(v.Salario, 0) AS Salario,
        v.DiasLaboralesTipo,
        v.AclaracionesHorario,
        v.Actividades,
        v.ResumenOferta,
        v.Habilidades,
        v.Competencias,
        v.OtrasPrest,
        v.PrestacionesLey,
        v.Capacitacion,
        v.Planta,
        v.Promocion,
        v.Edad1,
        v.Edad2,
        v.Vigencia,
        v.Fecha_dt,
        v.Estatus,
        ISNULL(e.Nombre, 'Empresa Registrada en SNE') AS EmpresaNombre,
        ISNULL(e.PSServicio, '') AS GiroEmpresa,
        ISNULL(m.Nombre, 'Chiapas') AS MunicipioNombre,
        ISNULL(esc.Descripcion, 'No especificada') AS EscolaridadMinima,
        (SELECT COUNT(1) FROM PostulacionesPublicas pp WHERE pp.CveVacante = v.CveVacante) AS TotalPostulacionesPublicas
    FROM Vacantes v WITH (NOLOCK)
    LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN CatMunicipios m WITH (NOLOCK) ON v.CveMunicipio = m.CveMunicipios
    LEFT JOIN CatEscolaridad esc WITH (NOLOCK) ON v.CveEscolaridadMin = esc.CveEscolaridad
    WHERE (v.NoVacante = @Identificador)
       OR (v.NoVacante = @CleanId)
       OR (@CveVacante IS NOT NULL AND v.CveVacante = @CveVacante)
       OR ('VAC-' + CAST(v.CveVacante AS VARCHAR(20)) = UPPER(@Identificador));
END
GO
PRINT '  - Stored Procedure sp_Public_GetVacantePorIdentificador creado/actualizado.';
GO

-- 3. STORED PROCEDURE: sp_Public_RegistrarPostulacion
-- Registra la postulación capturada en el formulario abierto tipo Google Forms
CREATE OR ALTER PROCEDURE [dbo].[sp_Public_RegistrarPostulacion]
    @IdentificadorVacante VARCHAR(50),
    @Nombre NVARCHAR(100),
    @Paterno NVARCHAR(100),
    @Materno NVARCHAR(100) = NULL,
    @Curp VARCHAR(18) = NULL,
    @Telefono VARCHAR(25),
    @Email NVARCHAR(150) = NULL,
    @Municipio NVARCHAR(150) = NULL,
    @Escolaridad NVARCHAR(100) = NULL,
    @Experiencia NVARCHAR(MAX) = NULL,
    @CvUrl NVARCHAR(500) = NULL,
    @CvNombreOriginal NVARCHAR(250) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SET @IdentificadorVacante = LTRIM(RTRIM(@IdentificadorVacante));

    DECLARE @CveVacante INT = NULL;
    DECLARE @NoVacante VARCHAR(50) = NULL;
    DECLARE @Puesto NVARCHAR(250) = NULL;
    DECLARE @Empresa NVARCHAR(250) = NULL;
    DECLARE @CleanId VARCHAR(50) = @IdentificadorVacante;

    -- Quitar prefijos comunes si existen
    IF UPPER(@CleanId) LIKE 'VAC-%'
        SET @CleanId = SUBSTRING(@CleanId, 5, 45);
    ELSE IF UPPER(@CleanId) LIKE 'VAC%'
        SET @CleanId = SUBSTRING(@CleanId, 4, 45);
    ELSE IF UPPER(@CleanId) LIKE 'V[0-9]%'
        SET @CleanId = SUBSTRING(@CleanId, 2, 45);

    -- Si el identificador limpio es numérico, extraer CveVacante
    IF ISNUMERIC(@CleanId) = 1 AND CHARINDEX('-', @CleanId) = 0
    BEGIN
        SET @CveVacante = TRY_CAST(@CleanId AS INT);
    END
    ELSE IF ISNUMERIC(@IdentificadorVacante) = 1 AND CHARINDEX('-', @IdentificadorVacante) = 0
    BEGIN
        SET @CveVacante = TRY_CAST(@IdentificadorVacante AS INT);
    END

    -- Localizar vacante
    SELECT TOP 1 
        @CveVacante = v.CveVacante, 
        @NoVacante = v.NoVacante,
        @Puesto = v.PuestoOfrecido,
        @Empresa = ISNULL(e.Nombre, 'Empresa SNE')
    FROM Vacantes v WITH (NOLOCK)
    LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa
    WHERE (@CveVacante IS NOT NULL AND v.CveVacante = @CveVacante)
       OR (v.NoVacante = @IdentificadorVacante)
       OR (v.NoVacante = @CleanId)
       OR ('VAC-' + CAST(v.CveVacante AS VARCHAR(20)) = UPPER(@IdentificadorVacante));

    IF @CveVacante IS NULL
    BEGIN
        RAISERROR('La vacante especificada no existe o no se encuentra disponible.', 16, 1);
        RETURN;
    END

    -- Generar consecutivo de folio único: e.g. SNE-QR-000001
    DECLARE @SiguienteId INT = ISNULL((SELECT MAX(IdPostulacion) FROM PostulacionesPublicas), 0) + 1;
    DECLARE @FolioPostulacion VARCHAR(30) = 'SNE-QR-' + RIGHT('000000' + CAST(@SiguienteId AS VARCHAR(10)), 6);

    INSERT INTO [dbo].[PostulacionesPublicas] (
        FolioPostulacion,
        CveVacante,
        NoVacante,
        Nombre,
        Paterno,
        Materno,
        Curp,
        Telefono,
        Email,
        Municipio,
        Escolaridad,
        Experiencia,
        CvUrl,
        CvNombreOriginal,
        FechaRegistro,
        Estatus
    )
    VALUES (
        @FolioPostulacion,
        @CveVacante,
        @NoVacante,
        LTRIM(RTRIM(@Nombre)),
        LTRIM(RTRIM(@Paterno)),
        NULLIF(LTRIM(RTRIM(@Materno)), ''),
        NULLIF(UPPER(LTRIM(RTRIM(@Curp))), ''),
        LTRIM(RTRIM(@Telefono)),
        NULLIF(LOWER(LTRIM(RTRIM(@Email))), ''),
        NULLIF(LTRIM(RTRIM(@Municipio)), ''),
        NULLIF(LTRIM(RTRIM(@Escolaridad)), ''),
        NULLIF(LTRIM(RTRIM(@Experiencia)), ''),
        @CvUrl,
        @CvNombreOriginal,
        GETDATE(),
        'Pendiente Contacto SNE'
    );

    DECLARE @IdPostulacion INT = SCOPE_IDENTITY();

    -- Devolver datos del registro para la confirmación
    SELECT 
        @IdPostulacion AS IdPostulacion,
        @FolioPostulacion AS FolioPostulacion,
        @CveVacante AS CveVacante,
        @NoVacante AS NoVacante,
        @Puesto AS PuestoOfrecido,
        @Empresa AS EmpresaNombre,
        @Telefono AS Telefono,
        @Nombre + ' ' + @Paterno + ISNULL(' ' + @Materno, '') AS CandidatoNombre,
        'Postulación registrada exitosamente' AS Mensaje;
END
GO
PRINT '  - Stored Procedure sp_Public_RegistrarPostulacion creado/actualizado.';
GO

-- 4. STORED PROCEDURE: sp_Public_ListarPostulacionesPorVacante
-- Consulta los candidatos que aplicaron por QR para una vacante específica
CREATE OR ALTER PROCEDURE [dbo].[sp_Public_ListarPostulacionesPorVacante]
    @CveVacante INT = NULL,
    @NoVacante VARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        pp.IdPostulacion,
        pp.FolioPostulacion,
        pp.CveVacante,
        pp.NoVacante,
        pp.Nombre,
        pp.Paterno,
        pp.Materno,
        RTRIM(CONCAT(pp.Nombre, ' ', pp.Paterno, ' ', ISNULL(pp.Materno, ''))) AS NombreCompleto,
        pp.Curp,
        pp.Telefono,
        pp.Email,
        pp.Municipio,
        pp.Escolaridad,
        pp.Experiencia,
        pp.CvUrl,
        pp.CvNombreOriginal,
        pp.FechaRegistro,
        pp.Estatus,
        pp.ObservacionesSNE,
        pp.AtendidoPor,
        pp.FechaAtencion,
        pp.IdBuscadorConvertido,
        v.PuestoOfrecido,
        ISNULL(e.Nombre, 'Empresa SNE') AS EmpresaNombre
    FROM PostulacionesPublicas pp WITH (NOLOCK)
    INNER JOIN Vacantes v WITH (NOLOCK) ON pp.CveVacante = v.CveVacante
    LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa
    WHERE (@CveVacante IS NULL OR pp.CveVacante = @CveVacante)
      AND (@NoVacante IS NULL OR pp.NoVacante = @NoVacante)
    ORDER BY pp.FechaRegistro DESC;
END
GO
PRINT '  - Stored Procedure sp_Public_ListarPostulacionesPorVacante creado/actualizado.';
GO

-- 5. STORED PROCEDURE: sp_Public_ActualizarEstatusPostulacion
CREATE OR ALTER PROCEDURE [dbo].[sp_Public_ActualizarEstatusPostulacion]
    @IdPostulacion INT,
    @Estatus NVARCHAR(50),
    @AtendidoPor NVARCHAR(150),
    @Observaciones NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE PostulacionesPublicas
    SET Estatus = @Estatus,
        AtendidoPor = @AtendidoPor,
        FechaAtencion = GETDATE(),
        ObservacionesSNE = ISNULL(@Observaciones, ObservacionesSNE)
    WHERE IdPostulacion = @IdPostulacion;

    SELECT @@ROWCOUNT AS FilasAfectadas;
END
GO
PRINT '  - Stored Procedure sp_Public_ActualizarEstatusPostulacion creado/actualizado.';
GO

PRINT 'Sprint 69 completado exitosamente.';
GO
