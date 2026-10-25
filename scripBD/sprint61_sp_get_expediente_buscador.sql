-- =========================================================================================
-- Sprint 61: Stored Procedure sp_GetExpedienteBuscador
-- Descripción:
--   Obtiene el expediente integral del buscador de empleo (citas, postulaciones,
--   colocaciones, eventos y pruebas psicométricas).
--   Incluye la lógica de roles donde si el usuario que registró la postulación/atención
--   tiene el rol de "Apoyo de Consejero de Empleo" (Rol 6 o Apoyo_Consejero), en el campo
--   ConsejeroReporte se retorna el nombre del Consejero titular al que está subordinado
--   (u.CveConsejero / supervisor), mientras que en ConsejeroCita se mantiene el nombre
--   del usuario que realizó la acción para visualización en pantalla.
-- =========================================================================================

IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_GetExpedienteBuscador]') AND type in (N'P', N'PC'))
    DROP PROCEDURE [dbo].[sp_GetExpedienteBuscador];
GO

CREATE PROCEDURE [dbo].[sp_GetExpedienteBuscador]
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
            NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
            uCita.user_name,
            'Personal SIVILAB'
        ) AS ConsejeroCita,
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
        COALESCE(
            NULLIF(LTRIM(RTRIM(uObs.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awObs.Nombre, '') + ' ' + ISNULL(awObs.Paterrno, '') + ' ' + ISNULL(awObs.Materno, ''))), ''),
            uObs.user_name,
            NULLIF(LTRIM(RTRIM(uUlt.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awUlt.Nombre, '') + ' ' + ISNULL(awUlt.Paterrno, '') + ' ' + ISNULL(awUlt.Materno, ''))), ''),
            uUlt.user_name,
            NULLIF(LTRIM(RTRIM(uCita.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awCita.Nombre, '') + ' ' + ISNULL(awCita.Paterrno, '') + ' ' + ISNULL(awCita.Materno, ''))), ''),
            uCita.user_name,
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
    LEFT JOIN Users uSupCita ON uCita.CveConsejero = uSupCita.CveUser
    LEFT JOIN Acceso_Web awSupCita ON uSupCita.user_name = awSupCita.UserName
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
        es.CveEnvio AS CveAtencion,
        es.CveVacante AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion
    FROM EnvioSeguimiento es
    LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN Users uEnv ON (es.CveUserEnvio = uEnv.CveUser OR es.CveConsejeroEnvio2 = uEnv.CveUser OR es.CveConsejeroEnvio = uEnv.user_name)
    LEFT JOIN Acceso_Web awEnv ON uEnv.user_name = awEnv.UserName
    LEFT JOIN Users uSupEnv ON uEnv.CveConsejero = uSupEnv.CveUser
    LEFT JOIN Acceso_Web awSupEnv ON uSupEnv.user_name = awSupEnv.UserName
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
        ISNULL(bp.EvaluadorUser, 'Bolsa Digital') AS ConsejeroReporte,
        NULL AS ConsejeroObservacion,
        CAST(NULL AS INT) AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion
    FROM BuscadorPsicometria bp
    WHERE bp.CveSolicitante = @CveSolicitante
    
    ORDER BY Fecha DESC, FechaObservacion DESC;
END
GO
