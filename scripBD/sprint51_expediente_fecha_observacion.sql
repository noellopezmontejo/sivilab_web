-- =========================================================================================
-- SPRINT 51: AGREGAR FECHA Y HORA DE OBSERVACIÓN AL EXPEDIENTE / SEGUIMIENTO DEL CANDIDATO
-- =========================================================================================

IF OBJECT_ID('sp_Buscador_Expediente', 'P') IS NOT NULL 
    DROP PROCEDURE sp_Buscador_Expediente;
GO

CREATE PROCEDURE sp_Buscador_Expediente
    @CveSolicitante INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        'CITA' AS Tipo,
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
        COALESCE(
            NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
            NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(uCita.user_name)), ''),
            'Personal SIVILAB'
        ) AS ConsejeroCita,
        COALESCE(
            NULLIF(LTRIM(RTRIM(ISNULL(awObs.Nombre, '') + ' ' + ISNULL(awObs.Paterrno, '') + ' ' + ISNULL(awObs.Materno, ''))), ''),
            NULLIF(LTRIM(RTRIM(uObs.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(uObs.user_name)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awUlt.Nombre, '') + ' ' + ISNULL(awUlt.Paterrno, '') + ' ' + ISNULL(awUlt.Materno, ''))), ''),
            NULLIF(LTRIM(RTRIM(uUlt.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(uUlt.user_name)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
            NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(uCita.user_name)), ''),
            'Personal SIVILAB'
        ) AS ConsejeroObservacion,
        a.CveAtencion AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(o.Fecha AS DATETIME) AS FechaObservacion,
        CAST(o.Hora AS VARCHAR(50)) AS HoraObservacion
    FROM AtencionSolicitante a
    LEFT JOIN SolicitanteObservacion o ON a.CveAtencion = o.CveAtencion
    LEFT JOIN CatEstatusCita c ON a.CveEstatusCita = c.CveEstatusCita
    LEFT JOIN Users uCita ON a.CveUser = uCita.CveUser
    LEFT JOIN Acceso_Web awCita ON uCita.user_name = awCita.UserName
    LEFT JOIN Users uObs ON o.CveUser = uObs.CveUser
    LEFT JOIN Acceso_Web awObs ON uObs.user_name = awObs.UserName
    LEFT JOIN Users uUlt ON o.CveUserUltimo = uUlt.CveUser
    LEFT JOIN Acceso_Web awUlt ON uUlt.user_name = awUlt.UserName
    WHERE a.CveSolicitante = @CveSolicitante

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
        ISNULL(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ISNULL(uEnv.Nombre, uEnv.user_name)) AS ConsejeroCita,
        NULL AS ConsejeroObservacion,
        es.CveEnvio AS CveAtencion,
        es.CveVacante AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion
    FROM EnvioSeguimiento es
    LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN Users uEnv ON es.CveUserEnvio = uEnv.CveUser
    LEFT JOIN Acceso_Web awEnv ON uEnv.user_name = awEnv.UserName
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
        NULL AS ConsejeroObservacion,
        CAST(NULL AS INT) AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion
    FROM EventoDetalleSolicitante eds
    LEFT JOIN Eventos ev ON eds.CveEvento = ev.CveEvento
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
        NULL AS ConsejeroObservacion,
        CAST(NULL AS INT) AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion
    FROM BuscadorPsicometria bp
    WHERE bp.CveSolicitante = @CveSolicitante

    ORDER BY Fecha DESC, FechaObservacion DESC;
END;
GO
