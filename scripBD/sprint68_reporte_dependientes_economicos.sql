-- ==============================================================================
-- SIVILAB - SPRINT 68: REPORTE DE DEPENDIENTES ECONÓMICOS Y PRIMERA INFANCIA
-- Procedimiento almacenado institucional para el listado general de dependientes
-- económicos de los buscadores de empleo en el Servicio Nacional de Empleo Chiapas.
-- ==============================================================================

USE dbempleos;
GO

IF OBJECT_ID('dbo.sp_Reporte_DependientesEconomicos', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_DependientesEconomicos;
GO

CREATE PROCEDURE dbo.sp_Reporte_DependientesEconomicos
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveUnOperativa INT = NULL,
    @CveMunicipio INT = NULL,
    @Busqueda VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    SELECT TOP 2500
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
        ISNULL(s.Ingresomensual, 0) AS IngresoMensual,
        CASE 
            WHEN ISNULL(s.Dependientes, 0) > 0 THEN s.Dependientes
            ELSE (ISNULL(s.Mayores, 0) + ISNULL(s.Menores, 0))
        END AS TotalDependientes,
        ISNULL(s.Mayores, 0) AS Mayores,
        CASE 
            WHEN ISNULL(s.Menores, 0) > 0 THEN s.Menores 
            ELSE ISNULL(piCount.TotalPI, 0)
        END AS Menores,
        ISNULL(piCount.TotalPI, 0) AS MenoresPrimeraInfancia,
        ISNULL(piDetalle.DetalleMenores, '') AS DetallePrimeraInfancia
    FROM dbo.Solicitante s
    OUTER APPLY (
        SELECT COUNT(*) AS TotalPI
        FROM dbo.SolicitantePrimeraInfancia pi
        WHERE pi.CveSolicitante = s.CveSolicitante
    ) piCount
    OUTER APPLY (
        SELECT STRING_AGG(CONCAT(
            CASE WHEN pi.CveGenero = 1 THEN 'Niño' WHEN pi.CveGenero = 2 THEN 'Niña' ELSE 'Menor' END,
            ' (',
            CASE WHEN pi.FechaNacimiento IS NOT NULL THEN CAST(DATEDIFF(YEAR, pi.FechaNacimiento, GETDATE()) AS VARCHAR) + ' años' ELSE 'Edad desc.' END,
            CASE WHEN ce.Descripcion IS NOT NULL THEN ' - ' + ce.Descripcion ELSE '' END,
            ')'
        ), ', ') AS DetalleMenores
        FROM dbo.SolicitantePrimeraInfancia pi
        LEFT JOIN dbo.CatEscolaridadPrimeraInfancia ce ON pi.CveEscolaridad = ce.CveEscolaridad
        WHERE pi.CveSolicitante = s.CveSolicitante
    ) piDetalle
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
    AND (
        ISNULL(s.Dependientes, 0) > 0 
        OR ISNULL(s.Mayores, 0) > 0 
        OR ISNULL(s.Menores, 0) > 0 
        OR ISNULL(piCount.TotalPI, 0) > 0
    )
    AND (@CveMunicipio IS NULL OR TRY_CAST(s.CveMunicipio AS INT) = @CveMunicipio OR (TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 AND (7000 + TRY_CAST(s.CveMunicipio AS INT)) = @CveMunicipio))
    AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa)
    AND (
        @Busqueda IS NULL 
        OR s.Curp LIKE '%' + @Busqueda + '%'
        OR s.Nombre LIKE '%' + @Busqueda + '%'
        OR s.Paterno LIKE '%' + @Busqueda + '%'
        OR s.Materno LIKE '%' + @Busqueda + '%'
        OR s.Email LIKE '%' + @Busqueda + '%'
        OR s.Telefono LIKE '%' + @Busqueda + '%'
        OR piDetalle.DetalleMenores LIKE '%' + @Busqueda + '%'
    )
    ORDER BY s.CveSolicitante DESC;
END;
GO
