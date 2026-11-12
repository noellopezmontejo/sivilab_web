-- ==============================================================================
-- sprint66_sp_reporte_sin_seguimiento.sql
-- Reporte de Postulados Sin Seguimiento (Postulados que no están colocados ni rechazados)
-- ==============================================================================
USE [dbempleos];
GO

-- 1. Actualizar sp_Reporte_ResumenEjecutivo para incluir TotalSinSeguimiento
CREATE OR ALTER PROCEDURE dbo.sp_Reporte_ResumenEjecutivo
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveUnOperativa INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    DECLARE @TotalBuscadores INT = 0;
    DECLARE @TotalEmpresas INT = 0;
    DECLARE @TotalVacantes INT = 0;
    DECLARE @VacantesActivas INT = 0;
    DECLARE @TotalPostulaciones INT = 0;
    DECLARE @TotalColocaciones INT = 0;
    DECLARE @TotalRechazados INT = 0;
    DECLARE @TotalSinSeguimiento INT = 0;
    DECLARE @TotalCitas INT = 0;
    DECLARE @TotalEventos INT = 0;

    -- Buscadores en el periodo (a través de MunicipiosUnidades y CveUnOperativa)
    SELECT @TotalBuscadores = COUNT(*) 
    FROM dbo.Solicitante s
    LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = 
        CASE 
            WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
            WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
            WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
            ELSE NULL
        END
    WHERE (s.FechaRegistro BETWEEN @FechaInicio AND @FechaFin OR (s.FechaRegistro IS NULL AND CAST(s.Fecha_Alta_dt AS DATE) BETWEEN @FechaInicio AND @FechaFin))
      AND (@CveUnOperativa IS NULL OR COALESCE(mu.CveUnOperativa, NULLIF(TRY_CAST(s.CveUnOperativa AS INT), 0)) = @CveUnOperativa);

    -- Empresas en el periodo (a través de CatEmpresa.CveUser = Users.CveUser)
    SELECT @TotalEmpresas = COUNT(*)
    FROM dbo.CatEmpresa e
    LEFT JOIN dbo.Users u ON TRY_CAST(e.CveUser AS INT) = u.CveUser
    WHERE (e.FechaRegistro BETWEEN @FechaInicio AND @FechaFin OR (e.FechaRegistro IS NULL AND e.FechaRegistro_dt BETWEEN @FechaInicio AND @FechaFin))
      AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa);

    -- Vacantes en el periodo (directo Vacantes.CveUnOpertiva)
    SELECT 
        @TotalVacantes = COUNT(*),
        @VacantesActivas = SUM(CASE WHEN v.Estatus = 1 AND (v.Vigencia >= CAST(GETDATE() AS DATE) OR v.Vigencia IS NULL) THEN 1 ELSE 0 END)
    FROM dbo.Vacantes v
    WHERE (v.Fecha BETWEEN @FechaInicio AND @FechaFin)
      AND (@CveUnOperativa IS NULL OR TRY_CAST(v.CveUnOpertiva AS INT) = @CveUnOperativa);

    -- Postulaciones en el periodo (a través de EnvioSeguimiento.CveUserEnvio = Users.CveUser)
    SELECT @TotalPostulaciones = COUNT(*)
    FROM dbo.EnvioSeguimiento es
    LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
    WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
      AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa);

    -- Colocaciones en el periodo (a través de EnvioSeguimiento.CveUserEnvio = Users.CveUser)
    SELECT @TotalColocaciones = COUNT(*)
    FROM dbo.EnvioSeguimiento es
    LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
    WHERE (es.Status = 4 OR es.Colocado = 'S')
      AND ((es.FechaCol IS NOT NULL AND CAST(es.FechaCol AS DATE) BETWEEN @FechaInicio AND @FechaFin)
           OR (es.FechaCol IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin))
      AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa);

    -- Rechazos en el periodo (a través de EnvioSeguimiento.CveUserEnvio = Users.CveUser)
    SELECT @TotalRechazados = COUNT(*)
    FROM dbo.EnvioSeguimiento es
    LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
    WHERE (es.Status = 3 OR es.Rechazado = 'S')
      AND ((es.FechaRechazo IS NOT NULL AND CAST(es.FechaRechazo AS DATE) BETWEEN @FechaInicio AND @FechaFin)
           OR (es.FechaRechazo IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin))
      AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa);

    -- Postulados Sin Seguimiento (Postulados que NO están Colocados ni Rechazados)
    SELECT @TotalSinSeguimiento = COUNT(*)
    FROM dbo.EnvioSeguimiento es
    LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
    WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
      AND (es.Status NOT IN (3, 4) OR es.Status IS NULL)
      AND (es.Colocado IS NULL OR es.Colocado <> 'S')
      AND (es.Rechazado IS NULL OR es.Rechazado <> 'S')
      AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa);

    -- Citas (directo AtencionSolicitante.CveUnOperativa)
    SELECT @TotalCitas = COUNT(*)
    FROM dbo.AtencionSolicitante a
    WHERE (CAST(a.Fecha AS DATE) BETWEEN @FechaInicio AND @FechaFin)
      AND (@CveUnOperativa IS NULL OR a.CveUnOperativa = @CveUnOperativa);

    -- Eventos (directo Eventos.CveUnOperativa)
    SELECT @TotalEventos = COUNT(*)
    FROM dbo.Eventos ev
    WHERE (CAST(ev.FechaEvento AS DATE) BETWEEN @FechaInicio AND @FechaFin)
      AND (@CveUnOperativa IS NULL OR ev.CveUnOperativa = @CveUnOperativa);

    DECLARE @TasaColocacion DECIMAL(5,2) = 0.0;
    IF @TotalPostulaciones > 0
        SET @TasaColocacion = ROUND((CAST(@TotalColocaciones AS DECIMAL(10,2)) / CAST(@TotalPostulaciones AS DECIMAL(10,2))) * 100.0, 2);

    DECLARE @NombreOficina VARCHAR(150) = 'Todas las Oficinas';
    IF @CveUnOperativa IS NOT NULL
        SELECT @NombreOficina = ISNULL(Nombre, 'Todas las Oficinas') 
        FROM dbo.CatUnOperativa 
        WHERE CveUnOperativa = @CveUnOperativa;

    SELECT 
        @NombreOficina AS NombreOficina,
        @NombreOficina AS UnidadOperativa,
        @CveUnOperativa AS CveUnOperativa,
        ISNULL(@TotalBuscadores, 0) AS TotalBuscadores,
        ISNULL(@TotalEmpresas, 0) AS TotalEmpresas,
        ISNULL(@TotalVacantes, 0) AS TotalVacantes,
        ISNULL(@VacantesActivas, 0) AS VacantesActivas,
        ISNULL(@TotalPostulaciones, 0) AS TotalPostulaciones,
        ISNULL(@TotalColocaciones, 0) AS TotalColocaciones,
        ISNULL(@TotalRechazados, 0) AS TotalRechazados,
        ISNULL(@TotalSinSeguimiento, 0) AS TotalSinSeguimiento,
        ISNULL(@TasaColocacion, 0.0) AS TasaColocacion,
        ISNULL(@TotalCitas, 0) AS TotalCitas,
        ISNULL(@TotalEventos, 0) AS TotalEventos;
END
GO

-- 2. Nuevo SP: sp_Reporte_SinSeguimiento
CREATE OR ALTER PROCEDURE dbo.sp_Reporte_SinSeguimiento
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveEmpresa INT = NULL,
    @CveUnOperativa INT = NULL,
    @Busqueda VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    SELECT TOP 1000
        es.CveEnvio AS IdPostulacion,
        ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
        ISNULL(v.PuestoOfrecido, 'Oferta General') AS PuestoOfrecido,
        ISNULL(emp.Nombre, 'Empresa General') AS EmpresaNombre,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        s.CveSolicitante,
        ISNULL(s.Curp, 'SIN CURP') AS Curp,
        RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
        ISNULL(s.Telefono, 'N/A') AS TelefonoBuscador,
        ISNULL(s.Email, 'N/A') AS CorreoBuscador,
        CAST(es.FechaEnvio AS DATE) AS FechaEnvio,
        DATEDIFF(DAY, es.FechaEnvio, GETDATE()) AS DiasSinSeguimiento,
        CASE 
            WHEN es.Status = 2 THEN 'En Proceso'
            ELSE 'Enviado / Pendiente'
        END AS EstatusPostulacion,
        ISNULL(es.Observacion, 'Pendiente de seguimiento') AS MotivoOObservacion,
        ISNULL(es.CveConsejeroEnvio, 'Sistema') AS ConsejeroEnvio
    FROM dbo.EnvioSeguimiento es
    LEFT JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
    LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
    LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
    LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
    WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
      AND (es.Status NOT IN (3, 4) OR es.Status IS NULL)
      AND (es.Colocado IS NULL OR es.Colocado <> 'S')
      AND (es.Rechazado IS NULL OR es.Rechazado <> 'S')
      AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
      AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
      AND (
          @Busqueda IS NULL 
          OR s.Curp LIKE '%' + @Busqueda + '%'
          OR s.Nombre LIKE '%' + @Busqueda + '%'
          OR s.Paterno LIKE '%' + @Busqueda + '%'
          OR s.Materno LIKE '%' + @Busqueda + '%'
          OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
          OR emp.Nombre LIKE '%' + @Busqueda + '%'
          OR es.CveConsejeroEnvio LIKE '%' + @Busqueda + '%'
      )
    ORDER BY es.FechaEnvio ASC;
END
GO
