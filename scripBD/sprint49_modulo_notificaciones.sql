-- ==========================================================================================
-- SPRINT 49: MÓDULO DE NOTIFICACIONES Y ALERTAS DEL SISTEMA SIVILAB (PERSONALIZADO POR CONSEJERO Y FECHAS)
-- Descripción:
--   1. Procedimiento sp_ObtenerResumenNotificaciones: Calcula contadores en tiempo real
--      filtrados por consejero (si aplica) y rango de fechas (default: mes actual).
--   2. Procedimiento sp_ObtenerNotificacionesSistema: Devuelve las alertas detalladas
--      ordenadas por severidad y fecha, respetando filtros de usuario y temporalidad.
-- ==========================================================================================

-- ------------------------------------------------------------------------------------------
-- 1. PROCEDIMIENTO: sp_ObtenerResumenNotificaciones
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_ObtenerResumenNotificaciones', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_ObtenerResumenNotificaciones;
GO

CREATE PROCEDURE dbo.sp_ObtenerResumenNotificaciones
    @CveUser INT = NULL,
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Hoy DATE = CAST(GETDATE() AS DATE);
    DECLARE @UserName VARCHAR(100) = NULL;

    -- Si no se indican fechas, por default se toma el mes en curso
    IF @FechaInicio IS NULL
        SET @FechaInicio = DATEFROMPARTS(YEAR(@Hoy), MONTH(@Hoy), 1);
    IF @FechaFin IS NULL
        SET @FechaFin = EOMONTH(@Hoy);

    IF @CveUser IS NOT NULL AND @CveUser > 0
    BEGIN
        SELECT TOP 1 @UserName = user_name FROM Users WHERE CveUser = @CveUser;
    END

    -- 1. Citas Vencidas no atendidas en el periodo
    DECLARE @CitasVencidas INT = 0;
    SELECT @CitasVencidas = COUNT(1)
    FROM AtencionSolicitante a
    WHERE CAST(a.Fecha AS DATE) < @Hoy
      AND CAST(a.Fecha AS DATE) >= @FechaInicio
      AND CAST(a.Fecha AS DATE) <= @FechaFin
      AND a.CveEstatusCita = 1
      AND (@CveUser IS NULL OR a.CveUser = @CveUser OR (@UserName IS NOT NULL AND a.Consejera = @UserName));

    -- 2. Postulaciones sin seguimiento (> 5 días) enviadas en el periodo
    DECLARE @PostulacionesSinSeg INT = 0;
    SELECT @PostulacionesSinSeg = COUNT(1)
    FROM EnvioSeguimiento e
    WHERE CAST(e.FechaEnvio AS DATE) >= @FechaInicio
      AND CAST(e.FechaEnvio AS DATE) <= @FechaFin
      AND e.FechaEnvio <= DATEADD(DAY, -5, @Hoy)
      AND (e.FechaSeg IS NULL AND e.FechaCol IS NULL AND e.FechaRechazo IS NULL AND e.FechaCancelado IS NULL)
      AND (e.Colocado IS NULL OR e.Colocado = 0)
      AND (e.Rechazado IS NULL OR e.Rechazado = 0)
      AND (e.Cancelado IS NULL OR e.Cancelado = 0)
      AND (@CveUser IS NULL OR e.CveConsejeroEnvio2 = @CveUser OR (@UserName IS NOT NULL AND e.CveConsejeroEnvio = @UserName));

    -- 3. Ofertas activas vigentes sin postulaciones en el periodo
    DECLARE @OfertasSinPostulantes INT = 0;
    SELECT @OfertasSinPostulantes = COUNT(1)
    FROM Vacantes v
    WHERE v.Estatus = 1
      AND v.Vigencia >= @Hoy
      AND CAST(v.Vigencia AS DATE) >= @FechaInicio
      AND CAST(v.Vigencia AS DATE) <= @FechaFin
      AND NOT EXISTS (SELECT 1 FROM EnvioSeguimiento e WHERE e.CveVacante = v.CveVacante)
      AND (@UserName IS NULL OR v.user_name = @UserName);

    -- 4. Baterías psicométricas registradas en el periodo
    DECLARE @PsicometriaCount INT = 0;
    SELECT @PsicometriaCount = COUNT(DISTINCT CveSolicitante)
    FROM BuscadorPsicometria p
    WHERE CAST(p.FechaRegistro AS DATE) >= @FechaInicio
      AND CAST(p.FechaRegistro AS DATE) <= @FechaFin
      AND (@UserName IS NULL OR p.EvaluadorUser = @UserName);

    SELECT 
        @CitasVencidas AS CitasVencidas,
        @PostulacionesSinSeg AS PostulacionesSinSeg,
        @OfertasSinPostulantes AS OfertasSinPostulantes,
        @PsicometriaCount AS PsicometriaCount,
        (@CitasVencidas + @PostulacionesSinSeg + @OfertasSinPostulantes) AS TotalAlertas;
END;
GO

-- ------------------------------------------------------------------------------------------
-- 2. PROCEDIMIENTO: sp_ObtenerNotificacionesSistema
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_ObtenerNotificacionesSistema', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_ObtenerNotificacionesSistema;
GO

CREATE PROCEDURE dbo.sp_ObtenerNotificacionesSistema
    @CveUser INT = NULL,
    @TipoFiltro VARCHAR(50) = NULL,
    @Top INT = 100,
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @Top IS NULL OR @Top <= 0 SET @Top = 100;
    IF @Top > 300 SET @Top = 300;

    DECLARE @Hoy DATE = CAST(GETDATE() AS DATE);
    DECLARE @UserName VARCHAR(100) = NULL;

    -- Si no se indican fechas, por default se toma el mes en curso
    IF @FechaInicio IS NULL
        SET @FechaInicio = DATEFROMPARTS(YEAR(@Hoy), MONTH(@Hoy), 1);
    IF @FechaFin IS NULL
        SET @FechaFin = EOMONTH(@Hoy);

    IF @CveUser IS NOT NULL AND @CveUser > 0
    BEGIN
        SELECT TOP 1 @UserName = user_name FROM Users WHERE CveUser = @CveUser;
    END

    -- Tabla temporal consolidada para todas las alertas
    CREATE TABLE #AlertasConsolidadas (
        Id VARCHAR(100) NOT NULL,
        Tipo VARCHAR(50) NOT NULL,
        Categoria VARCHAR(50) NOT NULL,
        Severidad VARCHAR(20) NOT NULL, -- CRITICA, ALTA, MEDIA, INFO
        IdReferencia INT NOT NULL,
        IdSecundario INT NULL,
        Titulo NVARCHAR(200) NOT NULL,
        Subtitulo NVARCHAR(200) NULL,
        Detalle NVARCHAR(500) NULL,
        PersonaNombre NVARCHAR(200) NULL,
        PersonaCurp NVARCHAR(50) NULL,
        PersonaEmail NVARCHAR(150) NULL,
        PersonaTelefono NVARCHAR(50) NULL,
        EmpresaNombre NVARCHAR(200) NULL,
        Puesto NVARCHAR(200) NULL,
        FechaEvento DATETIME NULL,
        DiasTranscurridos INT NULL,
        ConsejeroResponsable NVARCHAR(100) NULL,
        AccionSugerida VARCHAR(50) NOT NULL -- ATENDER_CITA, DAR_SEGUIMIENTO, BUSCAR_CANDIDATOS, ENVIAR_GUIA_CORREO
    );

    -- --------------------------------------------------------------------------------------
    -- 1. CITAS VENCIDAS NO ATENDIDAS
    -- --------------------------------------------------------------------------------------
    IF @TipoFiltro IS NULL OR @TipoFiltro = 'ALL' OR @TipoFiltro = 'CITAS_VENCIDAS'
    BEGIN
        INSERT INTO #AlertasConsolidadas
        SELECT TOP (@Top)
            'CITA-' + CAST(a.CveAtencion AS VARCHAR(20)) AS Id,
            'CITA_VENCIDA' AS Tipo,
            'Citas y Agenda' AS Categoria,
            CASE 
                WHEN DATEDIFF(DAY, a.Fecha, @Hoy) >= 3 THEN 'CRITICA'
                ELSE 'ALTA'
            END AS Severidad,
            a.CveAtencion AS IdReferencia,
            a.CveSolicitante AS IdSecundario,
            'Cita de atención vencida sin atender' AS Titulo,
            ISNULL(s.Nombre, '') + ' ' + ISNULL(s.Paterno, '') + ' ' + ISNULL(s.Materno, '') AS Subtitulo,
            'La cita programada para el ' + CONVERT(VARCHAR(10), a.Fecha, 103) + ' a las ' + ISNULL(a.Hora, 'S/H') + ' no ha sido atendida por el consejero.' AS Detalle,
            ISNULL(s.Nombre, '') + ' ' + ISNULL(s.Paterno, '') + ' ' + ISNULL(s.Materno, '') AS PersonaNombre,
            s.Curp AS PersonaCurp,
            s.Email AS PersonaEmail,
            s.Telefono AS PersonaTelefono,
            NULL AS EmpresaNombre,
            NULL AS Puesto,
            a.Fecha AS FechaEvento,
            DATEDIFF(DAY, a.Fecha, @Hoy) AS DiasTranscurridos,
            ISNULL(a.Consejera, 'Consejero SIVILAB') AS ConsejeroResponsable,
            'ATENDER_CITA' AS AccionSugerida
        FROM AtencionSolicitante a
        LEFT JOIN Solicitante s ON a.CveSolicitante = s.CveSolicitante
        WHERE CAST(a.Fecha AS DATE) < @Hoy
          AND CAST(a.Fecha AS DATE) >= @FechaInicio
          AND CAST(a.Fecha AS DATE) <= @FechaFin
          AND a.CveEstatusCita = 1
          AND (@CveUser IS NULL OR a.CveUser = @CveUser OR (@UserName IS NOT NULL AND a.Consejera = @UserName))
        ORDER BY a.Fecha DESC;
    END

    -- --------------------------------------------------------------------------------------
    -- 2. POSTULACIONES ENVIADAS SIN SEGUIMIENTO (> 5 DÍAS)
    -- --------------------------------------------------------------------------------------
    IF @TipoFiltro IS NULL OR @TipoFiltro = 'ALL' OR @TipoFiltro = 'POSTULACIONES_SIN_SEG'
    BEGIN
        INSERT INTO #AlertasConsolidadas
        SELECT TOP (@Top)
            'ENVIO-' + CAST(e.CveEnvio AS VARCHAR(20)) AS Id,
            'POSTULACION_SIN_SEGUIMIENTO' AS Tipo,
            'Seguimiento a Candidatos' AS Categoria,
            CASE 
                WHEN DATEDIFF(DAY, e.FechaEnvio, @Hoy) >= 10 THEN 'CRITICA'
                ELSE 'ALTA'
            END AS Severidad,
            e.CveEnvio AS IdReferencia,
            e.CveSolicitante AS IdSecundario,
            'Canalización sin estatus ni seguimiento registrado' AS Titulo,
            ISNULL(s.Nombre, '') + ' ' + ISNULL(s.Paterno, '') + ' ' + ISNULL(s.Materno, '') + ' — ' + ISNULL(v.PuestoOfrecido, 'Vacante') AS Subtitulo,
            'Candidato enviado hace ' + CAST(DATEDIFF(DAY, e.FechaEnvio, @Hoy) AS VARCHAR(10)) + ' días a la empresa ' + ISNULL(emp.Nombre, 'S/E') + ' sin registrar resultado (Colocado/Rechazado).' AS Detalle,
            ISNULL(s.Nombre, '') + ' ' + ISNULL(s.Paterno, '') + ' ' + ISNULL(s.Materno, '') AS PersonaNombre,
            s.Curp AS PersonaCurp,
            s.Email AS PersonaEmail,
            s.Telefono AS PersonaTelefono,
            emp.Nombre AS EmpresaNombre,
            v.PuestoOfrecido AS Puesto,
            e.FechaEnvio AS FechaEvento,
            DATEDIFF(DAY, e.FechaEnvio, @Hoy) AS DiasTranscurridos,
            ISNULL(e.CveConsejeroEnvio, 'Consejero SIVILAB') AS ConsejeroResponsable,
            'DAR_SEGUIMIENTO' AS AccionSugerida
        FROM EnvioSeguimiento e
        LEFT JOIN Solicitante s ON e.CveSolicitante = s.CveSolicitante
        LEFT JOIN Vacantes v ON e.CveVacante = v.CveVacante
        LEFT JOIN CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
        WHERE (e.FechaSeg IS NULL AND e.FechaCol IS NULL AND e.FechaRechazo IS NULL AND e.FechaCancelado IS NULL)
          AND CAST(e.FechaEnvio AS DATE) >= @FechaInicio
          AND CAST(e.FechaEnvio AS DATE) <= @FechaFin
          AND e.FechaEnvio <= DATEADD(DAY, -5, @Hoy)
          AND (e.Colocado IS NULL OR e.Colocado = 0)
          AND (e.Rechazado IS NULL OR e.Rechazado = 0)
          AND (e.Cancelado IS NULL OR e.Cancelado = 0)
          AND (@CveUser IS NULL OR e.CveConsejeroEnvio2 = @CveUser OR (@UserName IS NOT NULL AND e.CveConsejeroEnvio = @UserName))
        ORDER BY e.FechaEnvio DESC;
    END

    -- --------------------------------------------------------------------------------------
    -- 3. OFERTAS CAPTURADAS SIN POSTULACIONES
    -- --------------------------------------------------------------------------------------
    IF @TipoFiltro IS NULL OR @TipoFiltro = 'ALL' OR @TipoFiltro = 'OFERTAS_SIN_POST'
    BEGIN
        INSERT INTO #AlertasConsolidadas
        SELECT TOP (@Top)
            'VACANTE-' + CAST(v.CveVacante AS VARCHAR(20)) AS Id,
            'OFERTA_SIN_POSTULANTES' AS Tipo,
            'Ofertas de Empleo' AS Categoria,
            'MEDIA' AS Severidad,
            v.CveVacante AS IdReferencia,
            ISNULL(v.CveEmpresa, 0) AS IdSecundario,
            'Vacante activa sin candidatos postulados' AS Titulo,
            ISNULL(v.PuestoOfrecido, 'Vacante') + ' — ' + ISNULL(emp.Nombre, 'Empresa') AS Subtitulo,
            'Oferta disponible con ' + CAST(ISNULL(v.NoPlazas, 1) AS VARCHAR(10)) + ' plazas libres sin postulaciones registradas. Vigencia hasta ' + CONVERT(VARCHAR(10), v.Vigencia, 103) + '.' AS Detalle,
            NULL AS PersonaNombre,
            NULL AS PersonaCurp,
            NULL AS PersonaEmail,
            NULL AS PersonaTelefono,
            emp.Nombre AS EmpresaNombre,
            v.PuestoOfrecido AS Puesto,
            v.Vigencia AS FechaEvento,
            DATEDIFF(DAY, @Hoy, v.Vigencia) AS DiasTranscurridos,
            ISNULL(v.user_name, 'Consejero SIVILAB') AS ConsejeroResponsable,
            'BUSCAR_CANDIDATOS' AS AccionSugerida
        FROM Vacantes v
        LEFT JOIN CatEmpresa emp ON v.CveEmpresa = emp.CveEmpresa
        WHERE v.Estatus = 1
          AND v.Vigencia >= @Hoy
          AND CAST(v.Vigencia AS DATE) >= @FechaInicio
          AND CAST(v.Vigencia AS DATE) <= @FechaFin
          AND NOT EXISTS (SELECT 1 FROM EnvioSeguimiento e WHERE e.CveVacante = v.CveVacante)
          AND (@UserName IS NULL OR v.user_name = @UserName)
        ORDER BY v.CveVacante DESC;
    END

    -- --------------------------------------------------------------------------------------
    -- 4. BUSCADORES CON BATERÍA PSICOMÉTRICA ASIGNADA
    -- --------------------------------------------------------------------------------------
    IF @TipoFiltro IS NULL OR @TipoFiltro = 'ALL' OR @TipoFiltro = 'PSICOMETRIA'
    BEGIN
        INSERT INTO #AlertasConsolidadas
        SELECT TOP (@Top)
            'PSICO-' + CAST(p.Id AS VARCHAR(20)) AS Id,
            'PSICOMETRIA_ASIGNADA' AS Tipo,
            'Pruebas Psicométricas' AS Categoria,
            'INFO' AS Severidad,
            p.CveSolicitante AS IdReferencia,
            p.Id AS IdSecundario,
            'Evaluación psicométrica (' + p.TipoPrueba + ') registrada' AS Titulo,
            ISNULL(s.Nombre, '') + ' ' + ISNULL(s.Paterno, '') + ' ' + ISNULL(s.Materno, '') + ' — ' + p.TipoPrueba AS Subtitulo,
            'El candidato cuenta con prueba psicométrica en el sistema. Puede enviarle la guía de aplicación y credenciales de acceso por correo.' AS Detalle,
            ISNULL(s.Nombre, '') + ' ' + ISNULL(s.Paterno, '') + ' ' + ISNULL(s.Materno, '') AS PersonaNombre,
            s.Curp AS PersonaCurp,
            s.Email AS PersonaEmail,
            s.Telefono AS PersonaTelefono,
            NULL AS EmpresaNombre,
            p.TipoPrueba AS Puesto,
            p.FechaRegistro AS FechaEvento,
            DATEDIFF(DAY, p.FechaRegistro, @Hoy) AS DiasTranscurridos,
            ISNULL(p.EvaluadorUser, 'Consejero SIVILAB') AS ConsejeroResponsable,
            'ENVIAR_GUIA_CORREO' AS AccionSugerida
        FROM BuscadorPsicometria p
        LEFT JOIN Solicitante s ON p.CveSolicitante = s.CveSolicitante
        WHERE CAST(p.FechaRegistro AS DATE) >= @FechaInicio
          AND CAST(p.FechaRegistro AS DATE) <= @FechaFin
          AND (@UserName IS NULL OR p.EvaluadorUser = @UserName)
        ORDER BY p.Id DESC;
    END

    -- Consulta final con límite de seguridad @Top ordenada por prioridad y fecha
    SELECT TOP (@Top) * 
    FROM #AlertasConsolidadas
    ORDER BY 
        CASE Severidad 
            WHEN 'CRITICA' THEN 1 
            WHEN 'ALTA' THEN 2 
            WHEN 'MEDIA' THEN 3 
            ELSE 4 
        END,
        FechaEvento DESC;

    DROP TABLE #AlertasConsolidadas;
END;
GO
