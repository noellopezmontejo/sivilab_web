-- sprint66_expediente_seguimiento_y_filtro_eliminadas.sql
-- 1. Crear Stored Procedure sp_RegistrarObservacionCita
IF OBJECT_ID('dbo.sp_RegistrarObservacionCita', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_RegistrarObservacionCita;
GO

CREATE PROCEDURE dbo.sp_RegistrarObservacionCita
    @CveAtencion INT,
    @Observacion VARCHAR(MAX),
    @CveUser INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CveSolicitante INT;
    DECLARE @FechaHoy DATE = CAST(GETDATE() AS DATE);
    DECLARE @HoraActual VARCHAR(50) = RIGHT('0' + LTRIM(RIGHT(CONVERT(varchar, GETDATE(), 100), 7)), 7);

    SELECT @CveSolicitante = CveSolicitante
    FROM dbo.AtencionSolicitante
    WHERE CveAtencion = @CveAtencion;

    IF @CveSolicitante IS NULL
    BEGIN
        RAISERROR('La atención o cita especificada no existe.', 16, 1);
        RETURN;
    END

    IF @CveUser IS NULL
    BEGIN
        SELECT @CveUser = CveUser FROM dbo.AtencionSolicitante WHERE CveAtencion = @CveAtencion;
    END

    INSERT INTO dbo.SolicitanteObservacion (
        CveAtencion,
        CveSolicitante,
        Fecha,
        Hora,
        Observacion,
        CveUser,
        CveEstatus
    )
    VALUES (
        @CveAtencion,
        @CveSolicitante,
        @FechaHoy,
        @HoraActual,
        @Observacion,
        @CveUser,
        1
    );

    SELECT SCOPE_IDENTITY() AS CveObservacion;
END;
GO

-- 2. Actualizar sp_Buscador_Expediente para reflejar 'SEGUIMIENTO DE CITA' y filtrar citas eliminadas si no es Admin
IF OBJECT_ID('dbo.sp_Buscador_Expediente', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Buscador_Expediente;
GO

CREATE PROCEDURE dbo.sp_Buscador_Expediente
    @CveSolicitante INT,
    @EsAdmin BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        CASE 
            WHEN a.CveTipoCita = 10 
                 OR o.Observacion LIKE '%[LLAMADA CALL CENTER%' 
                 OR o.Observacion LIKE '%[SEGUIMIENTO DE CITA%' 
                 OR o.Observacion LIKE '%[SEGUIMIENTO LIBRE%' 
                 OR o.Observacion LIKE '%[ATENCIÓN LIBRE%'
                 OR orig.Descripcion LIKE '%LLAMADA%'
            THEN 'SEGUIMIENTO DE CITA'
            ELSE 'CITA'
        END AS Tipo,
        a.Fecha AS Fecha,
        ISNULL(o.Observacion, 'Cita registrada sin observaciones') AS Descripcion,
        ISNULL(c.Descripcion, 'Registrada') AS Estatus,
        NULL AS FechaEnvio,
        NULL AS FechaColocacion,
        NULL AS FechaRechazo,
        NULL AS PuestoOfrecido,
        CAST(NULL AS DECIMAL(18,2)) AS Sueldo,
        NULL AS EmpresaNombre,
        NULL AS EmpresaRFC,
        -- Quien atiende la cita (asignado)
        COALESCE(
            NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
            uCita.user_name,
            'Personal SIVILAB'
        ) AS ConsejeroCita,
        -- Consejero de reporte (para roles de apoyo subordinados)
        CASE 
            WHEN (awCita.Role = 'Apoyo_Consejero' OR awCita.Role LIKE '%Apoyo%' OR EXISTS (SELECT 1 FROM UsuarioRoles ur WHERE ur.UsuarioId = uCita.CveUser AND ur.RoleId = 6))
                 AND uCita.CveConsejero IS NOT NULL
            THEN COALESCE(
                NULLIF(LTRIM(RTRIM(uSupCita.Nombre)), ''),
                NULLIF(LTRIM(RTRIM(ISNULL(awSupCita.Nombre, '') + ' ' + ISNULL(awSupCita.Paterrno, '') + ' ' + ISNULL(awSupCita.Materno, ''))), ''),
                uSupCita.user_name
            )
            ELSE COALESCE(
                NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
                NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
                uCita.user_name,
                'Personal SIVILAB'
            )
        END AS ConsejeroReporte,
        -- Quien escribió la observación
        COALESCE(
            NULLIF(LTRIM(RTRIM(uObs.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awObs.Nombre, '') + ' ' + ISNULL(awObs.Paterrno, '') + ' ' + ISNULL(awObs.Materno, ''))), ''),
            uObs.user_name,
            NULLIF(LTRIM(RTRIM(uUlt.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awUlt.Nombre, '') + ' ' + ISNULL(awUlt.Paterrno, '') + ' ' + ISNULL(awUlt.Materno, ''))), ''),
            uUlt.user_name,
            CASE 
                WHEN (o.Observacion LIKE '%CALL CENTER%' OR o.Observacion LIKE '%ATENCIÓN CIUDADANA%' OR o.Observacion LIKE '%ATENCION CIUDADANA%' OR o.Fecha = a.FechaCanalizado) 
                     AND a.CveUserCanalizo IS NOT NULL
                THEN COALESCE(
                    NULLIF(LTRIM(RTRIM(uCan.Nombre)), ''),
                    NULLIF(LTRIM(RTRIM(ISNULL(awCan.Nombre, '') + ' ' + ISNULL(awCan.Paterrno, '') + ' ' + ISNULL(awCan.Materno, ''))), ''),
                    uCan.user_name,
                    NULLIF(LTRIM(RTRIM(a.CveUserCanalizo)), '')
                )
                ELSE NULL
            END,
            NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
            uCita.user_name,
            'Personal SIVILAB'
        ) AS ConsejeroObservacion,
        -- Quien generó/canalizó la cita (CveUserCanalizo)
        COALESCE(
            NULLIF(LTRIM(RTRIM(uCan.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awCan.Nombre, '') + ' ' + ISNULL(awCan.Paterrno, '') + ' ' + ISNULL(awCan.Materno, ''))), ''),
            uCan.user_name,
            NULLIF(LTRIM(RTRIM(a.CveUserCanalizo)), ''),
            NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
            uCita.user_name,
            'Personal SIVILAB'
        ) AS ConsejeroGenerador,
        a.CveAtencion AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(o.Fecha AS DATETIME) AS FechaObservacion,
        CAST(o.Hora AS VARCHAR(50)) AS HoraObservacion,
        ISNULL(orig.Descripcion, 'NO ESPECIFICADO') AS OrigenAtencion
    FROM dbo.AtencionSolicitante a
    LEFT JOIN dbo.SolicitanteObservacion o ON a.CveAtencion = o.CveAtencion
    LEFT JOIN dbo.CatEstatusCita c ON a.CveEstatusCita = c.CveEstatusCita
    LEFT JOIN dbo.CatOrigenCita orig ON a.CveOrigenAtencion = orig.CveOrigenCita
    LEFT JOIN dbo.Users uCita ON a.CveUser = uCita.CveUser
    LEFT JOIN dbo.Acceso_Web awCita ON uCita.user_name = awCita.UserName
    LEFT JOIN dbo.Users uSupCita ON uCita.CveConsejero = uSupCita.CveUser
    LEFT JOIN dbo.Acceso_Web awSupCita ON uSupCita.user_name = awSupCita.UserName
    LEFT JOIN dbo.Users uCan ON (uCan.CveUser = TRY_CAST(a.CveUserCanalizo AS INT) OR uCan.user_name = a.CveUserCanalizo)
    LEFT JOIN dbo.Acceso_Web awCan ON uCan.user_name = awCan.UserName
    LEFT JOIN dbo.Users uObs ON o.CveUser = uObs.CveUser
    LEFT JOIN dbo.Acceso_Web awObs ON uObs.user_name = awObs.UserName
    LEFT JOIN dbo.Users uUlt ON o.CveUserUltimo = uUlt.CveUser
    LEFT JOIN dbo.Acceso_Web awUlt ON uUlt.user_name = awUlt.UserName
    WHERE a.CveSolicitante = @CveSolicitante
      AND (@EsAdmin = 1 OR ISNULL(a.CveEstatusCita, 1) <> 7)

    UNION ALL

    SELECT 
        CASE WHEN es.Status = 4 THEN 'COLOCACION' ELSE 'POSTULACION' END AS Tipo,
        es.FechaEnvio AS Fecha,
        'Oferta: ' + ISNULL(v.PuestoOfrecido, 'Desconocida') AS Descripcion,
        CASE es.Status 
            WHEN 1 THEN 'Enviado' 
            WHEN 2 THEN 'En Proceso' 
            WHEN 3 THEN 'Rechazado' 
            WHEN 4 THEN 'Colocado' 
            ELSE 'Otro' 
        END AS Estatus,
        es.FechaEnvio AS FechaEnvio,
        es.FechaCol AS FechaColocacion,
        es.FechaRechazo AS FechaRechazo,
        v.PuestoOfrecido AS PuestoOfrecido,
        v.Salario AS Sueldo,
        e.Nombre AS EmpresaNombre,
        e.RFC AS EmpresaRFC,
        COALESCE(
            NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
            uEnv.user_name,
            'Consejero SIVILAB'
        ) AS ConsejeroCita,
        CASE 
            WHEN (awEnv.Role = 'Apoyo_Consejero' OR awEnv.Role LIKE '%Apoyo%' OR EXISTS (SELECT 1 FROM UsuarioRoles ur WHERE ur.UsuarioId = uEnv.CveUser AND ur.RoleId = 6))
                 AND uEnv.CveConsejero IS NOT NULL
            THEN COALESCE(
                NULLIF(LTRIM(RTRIM(uSupEnv.Nombre)), ''),
                NULLIF(LTRIM(RTRIM(ISNULL(awSupEnv.Nombre, '') + ' ' + ISNULL(awSupEnv.Paterrno, '') + ' ' + ISNULL(awSupEnv.Materno, ''))), ''),
                uSupEnv.user_name
            )
            ELSE COALESCE(
                NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
                NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
                uEnv.user_name,
                'Consejero SIVILAB'
            )
        END AS ConsejeroReporte,
        NULL AS ConsejeroObservacion,
        COALESCE(
            NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
            uEnv.user_name,
            'Consejero SIVILAB'
        ) AS ConsejeroGenerador,
        es.CveEnvio AS CveAtencion,
        es.CveVacante AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        CAST(NULL AS VARCHAR(100)) AS OrigenAtencion
    FROM dbo.EnvioSeguimiento es
    LEFT JOIN dbo.Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN dbo.CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN dbo.Users uEnv ON (es.CveUserEnvio = uEnv.CveUser OR es.CveConsejeroEnvio2 = uEnv.CveUser OR es.CveConsejeroEnvio = uEnv.user_name)
    LEFT JOIN dbo.Acceso_Web awEnv ON uEnv.user_name = awEnv.UserName
    LEFT JOIN dbo.Users uSupEnv ON uEnv.CveConsejero = uSupEnv.CveUser
    LEFT JOIN dbo.Acceso_Web awSupEnv ON uSupEnv.user_name = awSupEnv.UserName
    WHERE es.CveSolicitante = @CveSolicitante

    UNION ALL

    SELECT 
        'EVENTO' AS Tipo,
        eds.Fecha AS Fecha,
        ISNULL(ev.Descripcion, 'Evento de reclutamiento') AS Descripcion,
        'Asistió / Inscrito' AS Estatus,
        NULL AS FechaEnvio,
        NULL AS FechaColocacion,
        NULL AS FechaRechazo,
        NULL AS PuestoOfrecido,
        CAST(NULL AS DECIMAL(18,2)) AS Sueldo,
        NULL AS EmpresaNombre,
        NULL AS EmpresaRFC,
        NULL AS ConsejeroCita,
        NULL AS ConsejeroReporte,
        NULL AS ConsejeroObservacion,
        CAST(NULL AS VARCHAR(100)) AS ConsejeroGenerador,
        CAST(NULL AS INT) AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        CAST(NULL AS VARCHAR(100)) AS OrigenAtencion
    FROM dbo.EventoDetalleSolicitante eds
    LEFT JOIN dbo.Eventos ev ON eds.CveEvento = ev.CveEvento
    WHERE eds.CveSolicitante = @CveSolicitante

    UNION ALL
    
    SELECT 
        'PERFILAMIENTO_PSIC' AS Tipo,
        bp.FechaAplicacion AS Fecha,
        'Prueba ' + bp.TipoPrueba + ' aplicada.' AS Descripcion,
        'Aplicada' AS Estatus,
        NULL AS FechaEnvio,
        NULL AS FechaColocacion,
        NULL AS FechaRechazo,
        'Prueba Psicométrica: ' + bp.TipoPrueba AS PuestoOfrecido,
        CAST(NULL AS DECIMAL(18,2)) AS Sueldo,
        NULL AS EmpresaNombre,
        NULL AS EmpresaRFC,
        ISNULL(bp.EvaluadorUser, 'Bolsa Digital') AS ConsejeroCita,
        ISNULL(bp.EvaluadorUser, 'Bolsa Digital') AS ConsejeroReporte,
        NULL AS ConsejeroObservacion,
        ISNULL(bp.EvaluadorUser, 'Bolsa Digital') AS ConsejeroGenerador,
        CAST(NULL AS INT) AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        CAST(NULL AS VARCHAR(100)) AS OrigenAtencion
    FROM dbo.BuscadorPsicometria bp
    WHERE bp.CveSolicitante = @CveSolicitante
    
    ORDER BY Fecha DESC, FechaObservacion DESC;
END;
GO
