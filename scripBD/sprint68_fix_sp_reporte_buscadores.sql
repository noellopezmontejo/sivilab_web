-- ==============================================================================
-- SIVILAB - SPRINT 68: CORRECCIÓN DE sp_Reporte_Buscadores
-- Corrige el error de conversión de tipos de datos en la columna s.Estatus
-- (que es CHAR/VARCHAR) al compararse con números enteros.
-- ==============================================================================

USE dbempleos;
GO

IF OBJECT_ID('dbo.sp_Reporte_Buscadores', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Buscadores;
GO

CREATE PROCEDURE dbo.sp_Reporte_Buscadores
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveEscolaridad INT = NULL,
    @CveMunicipio INT = NULL,
    @CveUnOperativa INT = NULL,
    @Sexo VARCHAR(5) = NULL,
    @Busqueda VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    SELECT TOP 1000
        s.CveSolicitante,
        ISNULL(s.Curp, 'SIN CURP') AS Curp,
        RTRIM(LTRIM(ISNULL(s.Nombre, ''))) AS Nombre,
        RTRIM(LTRIM(ISNULL(s.Paterno, ''))) AS Paterno,
        RTRIM(LTRIM(ISNULL(s.Materno, ''))) AS Materno,
        RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS NombreCompleto,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        CASE 
            WHEN s.CveSexo = 1 THEN 'Masculino'
            WHEN s.CveSexo = 2 THEN 'Femenino'
            ELSE 'No especificado'
        END AS Sexo,
        CASE 
            WHEN s.FechaNac IS NOT NULL THEN DATEDIFF(YEAR, s.FechaNac, GETDATE())
            ELSE NULL 
        END AS Edad,
        ISNULL(e.Descripcion, 'Sin especificar') AS Escolaridad,
        ISNULL(m.Nombre, ISNULL(s.MUNICIPIO, 'Sin especificar')) AS Municipio,
        ISNULL(s.Telefono, 'N/A') AS Telefono,
        ISNULL(s.Email, 'N/A') AS Correo,
        ISNULL(s.FechaRegistro, CAST(s.Fecha_Alta_dt AS DATE)) AS FechaRegistro,
        CASE 
            WHEN s.Estatus IN ('1', 'A') THEN 'Activo'
            WHEN s.Estatus IN ('2', 'C') THEN 'Colocado'
            WHEN s.Estatus IN ('3', 'I', 'X') THEN 'Inactivo'
            ELSE 'Registrado'
        END AS EstatusDescripcion,
        ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveSolicitante = s.CveSolicitante), 0) AS TotalPostulaciones,
        ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveSolicitante = s.CveSolicitante AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS TotalColocaciones
    FROM dbo.Solicitante s
    LEFT JOIN dbo.CatEscolaridad e ON TRY_CAST(s.CveEscolaridad AS INT) = TRY_CAST(e.CveEscolaridad AS INT)
    LEFT JOIN dbo.CatMunicipios m ON (
        TRY_CAST(s.CveMunicipio AS INT) = TRY_CAST(m.CveMunicipios AS INT)
        OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = TRY_CAST(m.CveMunicipios AS INT))
    )
    LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = 
        CASE 
            WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
            WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
            WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
            ELSE NULL
        END
    LEFT JOIN dbo.CatUnOperativa uo ON COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = uo.CveUnOperativa
    WHERE (
        (s.FechaRegistro BETWEEN @FechaInicio AND @FechaFin)
        OR (s.FechaRegistro IS NULL AND CAST(s.Fecha_Alta_dt AS DATE) BETWEEN @FechaInicio AND @FechaFin)
    )
    AND (@CveEscolaridad IS NULL OR TRY_CAST(s.CveEscolaridad AS INT) = @CveEscolaridad)
    AND (@CveMunicipio IS NULL OR TRY_CAST(s.CveMunicipio AS INT) = @CveMunicipio OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = @CveMunicipio))
    AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa)
    AND (
        @Sexo IS NULL 
        OR (@Sexo IN ('1', 'M', 'H') AND s.CveSexo = 1)
        OR (@Sexo IN ('2', 'F') AND s.CveSexo = 2)
    )
    AND (
        @Busqueda IS NULL 
        OR s.Curp LIKE '%' + @Busqueda + '%'
        OR s.Nombre LIKE '%' + @Busqueda + '%'
        OR s.Paterno LIKE '%' + @Busqueda + '%'
        OR s.Materno LIKE '%' + @Busqueda + '%'
        OR s.Email LIKE '%' + @Busqueda + '%'
        OR s.Telefono LIKE '%' + @Busqueda + '%'
    );
END;
GO
