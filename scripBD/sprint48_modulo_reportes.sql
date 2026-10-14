-- ==============================================================================
-- sprint48_modulo_reportes.sql
-- Módulo Integral de Reportes SIVILAB: Buscadores, Empresas, Ofertas,
-- Postulaciones, Colocaciones, Rechazados, Citas, Eventos y Seguimiento
-- Reglas de Unión por Unidad Operativa:
--  - Buscadores: Solicitante.CveUnOperativa directo con CatUnOperativa
--  - Empresas: CatEmpresa.CveUser con Users.CveUser -> Users.CveUnOperativa
--  - Vacantes: Vacantes.CveUnOpertiva directo con CatUnOperativa
--  - Postulaciones, Colocaciones y Rechazos: EnvioSeguimiento.CveUserEnvio con Users.CveUser -> Users.CveUnOperativa
--  - Citas: AtencionSolicitante.CveUnOperativa directo con CatUnOperativa
--  - Eventos: Eventos.CveUnOperativa directo con CatUnOperativa
-- ==============================================================================
USE [dbempleos];
GO

-- 1. SP: sp_Reporte_ResumenEjecutivo
IF OBJECT_ID('dbo.sp_Reporte_ResumenEjecutivo', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_ResumenEjecutivo;
GO

CREATE PROCEDURE dbo.sp_Reporte_ResumenEjecutivo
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
        ISNULL(@TasaColocacion, 0.0) AS TasaColocacion,
        ISNULL(@TotalCitas, 0) AS TotalCitas,
        ISNULL(@TotalEventos, 0) AS TotalEventos;
END
GO


-- 2. SP: sp_Reporte_Buscadores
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
            WHEN s.Estatus = 1 THEN 'Activo'
            WHEN s.Estatus = 2 THEN 'Colocado'
            WHEN s.Estatus = 3 THEN 'Inactivo'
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
    )
    ORDER BY ISNULL(s.FechaRegistro, CAST(s.Fecha_Alta_dt AS DATE)) DESC;
END
GO


-- 3. SP: sp_Reporte_Empresas
IF OBJECT_ID('dbo.sp_Reporte_Empresas', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Empresas;
GO

CREATE PROCEDURE dbo.sp_Reporte_Empresas
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveMunicipio INT = NULL,
    @CveUnOperativa INT = NULL,
    @Busqueda VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    SELECT TOP 1000
        e.CveEmpresa,
        ISNULL(e.RFC, 'SIN RFC') AS RFC,
        ISNULL(e.Nombre, 'Sin Nombre') AS NombreComercial,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        ISNULL(m.Nombre, 'Sin especificar') AS Municipio,
        ISNULL(e.Telefono, 'N/A') AS Telefono,
        ISNULL(e.Email, 'N/A') AS Correo,
        ISNULL(e.Entrevistador, ISNULL(e.PSServicio, 'N/A')) AS Contacto,
        ISNULL(e.FechaRegistro, e.FechaRegistro_dt) AS FechaRegistro,
        ISNULL((SELECT COUNT(*) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa), 0) AS TotalVacantes,
        ISNULL((SELECT COUNT(*) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa AND v.Estatus = 1 AND (v.Vigencia >= CAST(GETDATE() AS DATE) OR v.Vigencia IS NULL)), 0) AS TotalVacantesActivas,
        ISNULL((SELECT SUM(ISNULL(v.NoPlazas, 1)) FROM dbo.Vacantes v WHERE v.CveEmpresa = e.CveEmpresa), 0) AS TotalPlazasOfertadas,
        ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante WHERE v.CveEmpresa = e.CveEmpresa AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS TotalColocados
    FROM dbo.CatEmpresa e
    LEFT JOIN dbo.CatMunicipios m ON e.CveMunicipios = m.CveMunicipios
    LEFT JOIN dbo.Users u ON TRY_CAST(e.CveUser AS INT) = u.CveUser
    LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
    WHERE (
        (e.FechaRegistro BETWEEN @FechaInicio AND @FechaFin)
        OR (e.FechaRegistro IS NULL AND e.FechaRegistro_dt BETWEEN @FechaInicio AND @FechaFin)
    )
    AND (@CveMunicipio IS NULL OR e.CveMunicipios = @CveMunicipio)
    AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
    AND (
        @Busqueda IS NULL 
        OR e.RFC LIKE '%' + @Busqueda + '%'
        OR e.Nombre LIKE '%' + @Busqueda + '%'
        OR e.Email LIKE '%' + @Busqueda + '%'
        OR e.Telefono LIKE '%' + @Busqueda + '%'
        OR e.Entrevistador LIKE '%' + @Busqueda + '%'
    )
    ORDER BY ISNULL(e.FechaRegistro, e.FechaRegistro_dt) DESC;
END
GO


-- 4. SP: sp_Reporte_Vacantes
IF OBJECT_ID('dbo.sp_Reporte_Vacantes', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Vacantes;
GO

CREATE PROCEDURE dbo.sp_Reporte_Vacantes
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveEmpresa INT = NULL,
    @CveUnOperativa INT = NULL,
    @Estatus INT = NULL,
    @SalarioMin DECIMAL(18,2) = NULL,
    @SalarioMax DECIMAL(18,2) = NULL,
    @Busqueda VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    SELECT TOP 1000
        v.CveVacante,
        ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
        ISNULL(v.PuestoOfrecido, 'Puesto no especificado') AS PuestoOfrecido,
        ISNULL(e.Nombre, 'Empresa Desconocida') AS EmpresaNombre,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        ISNULL(v.NoPlazas, 1) AS NoPlazas,
        ISNULL(v.Salario, 0) AS Salario,
        v.Vigencia,
        v.Fecha AS FechaRegistro,
        CASE 
            WHEN v.Vigencia IS NOT NULL THEN DATEDIFF(DAY, CAST(GETDATE() AS DATE), v.Vigencia)
            ELSE 999 
        END AS DiasRestantes,
        CASE 
            WHEN v.Estatus = 3 THEN 'Cancelada'
            WHEN v.Estatus = 2 OR (v.Vigencia IS NOT NULL AND v.Vigencia < CAST(GETDATE() AS DATE)) THEN 'Vencida'
            WHEN v.Estatus = 1 THEN 'Activa'
            WHEN v.Estatus = 4 THEN 'Cubierta'
            ELSE 'Registrada'
        END AS EstatusDescripcion,
        ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveVacante = v.CveVacante), 0) AS PostuladosCount,
        ISNULL((SELECT COUNT(*) FROM dbo.EnvioSeguimiento es WHERE es.CveVacante = v.CveVacante AND (es.Status = 4 OR es.Colocado = 'S')), 0) AS ColocadosCount
    FROM dbo.Vacantes v
    LEFT JOIN dbo.CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN dbo.CatUnOperativa uo ON TRY_CAST(v.CveUnOpertiva AS INT) = uo.CveUnOperativa
    WHERE (v.Fecha BETWEEN @FechaInicio AND @FechaFin)
    AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
    AND (@CveUnOperativa IS NULL OR TRY_CAST(v.CveUnOpertiva AS INT) = @CveUnOperativa)
    AND (
        @Estatus IS NULL 
        OR v.Estatus = @Estatus
        OR (@Estatus = 2 AND (v.Estatus = 2 OR (v.Vigencia IS NOT NULL AND v.Vigencia < CAST(GETDATE() AS DATE))))
    )
    AND (@SalarioMin IS NULL OR v.Salario >= @SalarioMin)
    AND (@SalarioMax IS NULL OR v.Salario <= @SalarioMax)
    AND (
        @Busqueda IS NULL 
        OR v.NoVacante LIKE '%' + @Busqueda + '%'
        OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
        OR e.Nombre LIKE '%' + @Busqueda + '%'
    )
    ORDER BY v.Fecha DESC;
END
GO


-- 5. SP: sp_Reporte_Postulaciones
IF OBJECT_ID('dbo.sp_Reporte_Postulaciones', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Postulaciones;
GO

CREATE PROCEDURE dbo.sp_Reporte_Postulaciones
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveEmpresa INT = NULL,
    @CveUnOperativa INT = NULL,
    @Status INT = NULL,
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
        CASE 
            WHEN es.Status = 4 OR es.Colocado = 'S' THEN 'Colocado'
            WHEN es.Status = 3 OR es.Rechazado = 'S' THEN 'Rechazado'
            WHEN es.Status = 2 THEN 'En Proceso'
            ELSE 'Enviado'
        END AS EstatusPostulacion,
        es.FechaCol AS FechaColocacion,
        es.FechaRechazo AS FechaRechazo,
        ISNULL(es.Observacion, 'Sin observaciones') AS MotivoOObservacion,
        ISNULL(es.CveConsejeroEnvio, 'Sistema') AS ConsejeroEnvio
    FROM dbo.EnvioSeguimiento es
    LEFT JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
    LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
    LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
    LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
    WHERE (CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
    AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
    AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
    AND (
        @Status IS NULL
        OR (@Status = 4 AND (es.Status = 4 OR es.Colocado = 'S'))
        OR (@Status = 3 AND (es.Status = 3 OR es.Rechazado = 'S'))
        OR (@Status = 2 AND es.Status = 2)
        OR (@Status = 1 AND (es.Status = 1 OR es.Status IS NULL))
    )
    AND (
        @Busqueda IS NULL 
        OR s.Curp LIKE '%' + @Busqueda + '%'
        OR s.Nombre LIKE '%' + @Busqueda + '%'
        OR s.Paterno LIKE '%' + @Busqueda + '%'
        OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
        OR emp.Nombre LIKE '%' + @Busqueda + '%'
        OR es.CveConsejeroEnvio LIKE '%' + @Busqueda + '%'
    )
    ORDER BY es.FechaEnvio DESC;
END
GO


-- 6. SP: sp_Reporte_Colocaciones
IF OBJECT_ID('dbo.sp_Reporte_Colocaciones', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Colocaciones;
GO

CREATE PROCEDURE dbo.sp_Reporte_Colocaciones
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
        es.CveEnvio AS IdColocacion,
        ISNULL(s.Curp, 'SIN CURP') AS Curp,
        RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
        ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
        ISNULL(v.PuestoOfrecido, 'Puesto Asignado') AS PuestoOfrecido,
        ISNULL(emp.Nombre, 'Empresa Contratante') AS EmpresaNombre,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        ISNULL(v.Salario, 0) AS Salario,
        ISNULL(es.FechaCol, CAST(es.FechaEnvio AS DATE)) AS FechaColocacion,
        ISNULL(es.CveConsejeroEnvio, 'Consejero SIVILAB') AS ConsejeroResponsable,
        ISNULL(m.Nombre, 'Chiapas') AS MunicipioEmpresa,
        ISNULL(es.Observacion, 'Colocación confirmada') AS Observacion
    FROM dbo.EnvioSeguimiento es
    JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
    LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
    LEFT JOIN dbo.CatMunicipios m ON emp.CveMunicipios = m.CveMunicipios
    LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
    LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
    WHERE (es.Status = 4 OR es.Colocado = 'S')
    AND (
        (es.FechaCol IS NOT NULL AND CAST(es.FechaCol AS DATE) BETWEEN @FechaInicio AND @FechaFin)
        OR (es.FechaCol IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
    )
    AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
    AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
    AND (
        @Busqueda IS NULL 
        OR s.Curp LIKE '%' + @Busqueda + '%'
        OR s.Nombre LIKE '%' + @Busqueda + '%'
        OR s.Paterno LIKE '%' + @Busqueda + '%'
        OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
        OR emp.Nombre LIKE '%' + @Busqueda + '%'
        OR es.CveConsejeroEnvio LIKE '%' + @Busqueda + '%'
    )
    ORDER BY ISNULL(es.FechaCol, es.FechaEnvio) DESC;
END
GO


-- 7. SP: sp_Reporte_Rechazados
IF OBJECT_ID('dbo.sp_Reporte_Rechazados', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Rechazados;
GO

CREATE PROCEDURE dbo.sp_Reporte_Rechazados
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
        es.CveEnvio AS IdRechazo,
        ISNULL(s.Curp, 'SIN CURP') AS Curp,
        RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
        ISNULL(v.NoVacante, CONCAT('VAC-', es.CveVacante)) AS NoVacante,
        ISNULL(v.PuestoOfrecido, 'Vacante Solicitada') AS PuestoOfrecido,
        ISNULL(emp.Nombre, 'Empresa Evaluadora') AS EmpresaNombre,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        ISNULL(es.FechaRechazo, CAST(es.FechaEnvio AS DATE)) AS FechaRechazo,
        ISNULL(es.Observacion, 'No cubrió el perfil solicitado') AS MotivoRechazo,
        ISNULL(es.CveConsejeroEnvio, 'Consejero SIVILAB') AS ConsejeroResponsable
    FROM dbo.EnvioSeguimiento es
    JOIN dbo.Solicitante s ON es.CveSolicitante = s.CveSolicitante
    LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN dbo.CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
    LEFT JOIN dbo.Users u ON TRY_CAST(es.CveUserEnvio AS INT) = u.CveUser
    LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
    WHERE (es.Status = 3 OR es.Rechazado = 'S')
    AND (
        (es.FechaRechazo IS NOT NULL AND CAST(es.FechaRechazo AS DATE) BETWEEN @FechaInicio AND @FechaFin)
        OR (es.FechaRechazo IS NULL AND CAST(es.FechaEnvio AS DATE) BETWEEN @FechaInicio AND @FechaFin)
    )
    AND (@CveEmpresa IS NULL OR v.CveEmpresa = @CveEmpresa)
    AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
    AND (
        @Busqueda IS NULL 
        OR s.Curp LIKE '%' + @Busqueda + '%'
        OR s.Nombre LIKE '%' + @Busqueda + '%'
        OR s.Paterno LIKE '%' + @Busqueda + '%'
        OR v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
        OR emp.Nombre LIKE '%' + @Busqueda + '%'
        OR es.Observacion LIKE '%' + @Busqueda + '%'
    )
    ORDER BY ISNULL(es.FechaRechazo, es.FechaEnvio) DESC;
END
GO


-- 8. SP: sp_Reporte_Citas
IF OBJECT_ID('dbo.sp_Reporte_Citas', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Citas;
GO

CREATE PROCEDURE dbo.sp_Reporte_Citas
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveConsejero INT = NULL,
    @CveUnOperativa INT = NULL,
    @CveEstatus INT = NULL,
    @Busqueda VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    SELECT TOP 1000
        a.CveAtencion AS CveCita,
        CAST(a.Fecha AS DATE) AS FechaCita,
        ISNULL(a.Hora, '09:00 a. m.') AS HoraCita,
        ISNULL(s.Curp, 'SIN CURP') AS Curp,
        RTRIM(LTRIM(CONCAT(s.Nombre, ' ', s.Paterno, ' ', s.Materno))) AS BuscadorNombre,
        ISNULL(s.Telefono, 'N/A') AS TelefonoBuscador,
        ISNULL(u.Nombre, ISNULL(a.Consejera, 'Consejero Asignado')) AS ConsejeroNombre,
        ISNULL(uo.Nombre, 'Sin Asignar') AS CentroAtencion,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        ISNULL(ec.Descripcion, 'Atendida') AS EstatusCita,
        'Atención y Consejería SNE' AS Observaciones
    FROM dbo.AtencionSolicitante a
    LEFT JOIN dbo.Solicitante s ON a.CveSolicitante = s.CveSolicitante
    LEFT JOIN dbo.Users u ON a.CveUser = u.CveUser
    LEFT JOIN dbo.CatUnOperativa uo ON a.CveUnOperativa = uo.CveUnOperativa
    LEFT JOIN dbo.CatEstatusCita ec ON a.CveEstatusCita = ec.CveEstatusCita
    WHERE (CAST(a.Fecha AS DATE) BETWEEN @FechaInicio AND @FechaFin)
    AND (@CveConsejero IS NULL OR a.CveUser = @CveConsejero)
    AND (@CveUnOperativa IS NULL OR a.CveUnOperativa = @CveUnOperativa)
    AND (@CveEstatus IS NULL OR a.CveEstatusCita = @CveEstatus)
    AND (
        @Busqueda IS NULL 
        OR s.Curp LIKE '%' + @Busqueda + '%'
        OR s.Nombre LIKE '%' + @Busqueda + '%'
        OR s.Paterno LIKE '%' + @Busqueda + '%'
        OR u.Nombre LIKE '%' + @Busqueda + '%'
        OR a.Consejera LIKE '%' + @Busqueda + '%'
    )
    ORDER BY a.Fecha DESC, a.CveAtencion DESC;
END
GO


-- 9. SP: sp_Reporte_Eventos
IF OBJECT_ID('dbo.sp_Reporte_Eventos', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Eventos;
GO

CREATE PROCEDURE dbo.sp_Reporte_Eventos
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @CveTipoEvento INT = NULL,
    @CveUnOperativa INT = NULL,
    @Busqueda VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    SELECT TOP 1000
        ev.CveEvento,
        ISNULL(ev.Descripcion, 'Feria de Empleo SNE') AS NombreEvento,
        CASE 
            WHEN ev.CveTipoEvento = 1 THEN 'Feria de Empleo Presencial'
            WHEN ev.CveTipoEvento = 2 THEN 'Jornada Laboral Comunitaria'
            WHEN ev.CveTipoEvento = 3 THEN 'Reclutamiento Masivo'
            WHEN ev.CveTipoEvento = 4 THEN 'Feria Virtual de Empleo'
            ELSE 'Evento Institucional'
        END AS TipoEvento,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        ISNULL(uo.Nombre, 'Sin Asignar') AS Sede,
        CAST(ev.FechaEvento AS DATE) AS FechaEvento,
        ISNULL(ev.NoEmpresa, (SELECT COUNT(DISTINCT d.CveVacante) FROM dbo.EventoDetalleOferta d WHERE d.CveEvento = ev.CveEvento)) AS EmpresasParticipantes,
        ISNULL(ev.NoOfertas, (SELECT COUNT(*) FROM dbo.EventoDetalleOferta d WHERE d.CveEvento = ev.CveEvento)) AS VacantesOfertadas,
        ISNULL(ev.NoPlazas, 0) AS PlazasDisponibles,
        ISNULL((SELECT COUNT(*) FROM dbo.EventoDetalleSolicitante ds WHERE ds.CveEvento = ev.CveEvento), (ISNULL(ev.AtendidosH, 0) + ISNULL(ev.AtendidosM, 0))) AS BuscadoresInscritos,
        (ISNULL(ev.ColocadosH, 0) + ISNULL(ev.ColocadosM, 0)) AS ColocadosEnEvento,
        CASE 
            WHEN ev.Vigente = 1 AND ev.FechaEvento >= CAST(GETDATE() AS DATE) THEN 'En Convocatoria'
            WHEN ev.Vigente = 1 THEN 'Realizado'
            ELSE 'Concluido'
        END AS EstatusEvento
    FROM dbo.Eventos ev
    LEFT JOIN dbo.CatUnOperativa uo ON ev.CveUnOperativa = uo.CveUnOperativa
    WHERE (CAST(ev.FechaEvento AS DATE) BETWEEN @FechaInicio AND @FechaFin)
    AND (@CveTipoEvento IS NULL OR ev.CveTipoEvento = @CveTipoEvento)
    AND (@CveUnOperativa IS NULL OR ev.CveUnOperativa = @CveUnOperativa)
    AND (
        @Busqueda IS NULL 
        OR ev.Descripcion LIKE '%' + @Busqueda + '%'
        OR uo.Nombre LIKE '%' + @Busqueda + '%'
    )
    ORDER BY ev.FechaEvento DESC;
END
GO


-- 10. SP: sp_Reporte_Seguimiento
IF OBJECT_ID('dbo.sp_Reporte_Seguimiento', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reporte_Seguimiento;
GO

CREATE PROCEDURE dbo.sp_Reporte_Seguimiento
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @UsuarioId INT = NULL,
    @CveUnOperativa INT = NULL,
    @Busqueda VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL SET @FechaInicio = DATEFROMPARTS(YEAR(GETDATE()), 1, 1);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);

    SELECT TOP 1000
        a.Id AS IdSeguimiento,
        a.FechaRegistro,
        COALESCE(
            u.Nombre, 
            CASE 
                WHEN a.ValoresNuevos IS NOT NULL AND ISJSON(a.ValoresNuevos) = 1 THEN JSON_VALUE(a.ValoresNuevos, '$.user_name')
                WHEN a.ValoresAnteriores IS NOT NULL AND ISJSON(a.ValoresAnteriores) = 1 THEN JSON_VALUE(a.ValoresAnteriores, '$.user_name')
                ELSE NULL 
            END,
            a.UserType, 
            'Sistema'
        ) AS ConsejeroNombre,
        ISNULL(uo.Nombre, 'Sin Asignar') AS UnidadOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreOficina,
        COALESCE(u.Rol, a.UserType) AS Rol,
        a.Accion AS TipoAccion,
        ISNULL(a.Tabla, 'General') AS Modulo,
        a.FilaId AS RegistroId,
        ISNULL(a.ValoresNuevos, a.ValoresAnteriores) AS Detalle
    FROM dbo.AuditLog a
    LEFT JOIN dbo.Users u ON a.UsuarioId = u.CveUser
        OR (a.UsuarioId IS NULL AND u.user_name = (
            CASE 
                WHEN a.ValoresNuevos IS NOT NULL AND ISJSON(a.ValoresNuevos) = 1 THEN JSON_VALUE(a.ValoresNuevos, '$.user_name')
                WHEN a.ValoresAnteriores IS NOT NULL AND ISJSON(a.ValoresAnteriores) = 1 THEN JSON_VALUE(a.ValoresAnteriores, '$.user_name')
                ELSE NULL 
            END
        ))
    LEFT JOIN dbo.CatUnOperativa uo ON u.CveUnOperativa = uo.CveUnOperativa
    WHERE (CAST(a.FechaRegistro AS DATE) BETWEEN @FechaInicio AND @FechaFin)
    AND (@UsuarioId IS NULL OR a.UsuarioId = @UsuarioId OR u.CveUser = @UsuarioId)
    AND (@CveUnOperativa IS NULL OR u.CveUnOperativa = @CveUnOperativa)
    AND (
        @Busqueda IS NULL 
        OR a.Accion LIKE '%' + @Busqueda + '%'
        OR a.Tabla LIKE '%' + @Busqueda + '%'
        OR u.Nombre LIKE '%' + @Busqueda + '%'
        OR u.user_name LIKE '%' + @Busqueda + '%'
        OR a.ValoresNuevos LIKE '%' + @Busqueda + '%'
    )
    ORDER BY a.FechaRegistro DESC;
END
GO
