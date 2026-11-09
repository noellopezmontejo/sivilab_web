-- =========================================================================================
-- SPRINT 65: CORRECCIÓN DE CONSEJERO GENERADOR, OBSERVADOR Y ATENCIÓN EN EL EXPEDIENTE
-- =========================================================================================

USE [dbempleos];
GO

-- 1. Actualizar sp_CrearCita para que la observación inicial se guarde con el CveUserCanalizo
ALTER PROCEDURE [dbo].[sp_CrearCita]
    @CveSolicitante INT,
    @CveHorario INT,
    @Fecha DATE,
    @CveOrigenAtencion INT,
    @CveEstatusCita INT,
    @CveUnOperativa INT,
    @CveUser INT = NULL,
    @CveTipoCita INT,
    @ChkEvento INT,
    @CveEvento INT = NULL,
    @Observaciones VARCHAR(MAX) = NULL,
    @CveUserCanalizo VARCHAR(10) = NULL,
    @CveAtencion INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @HoraActual VARCHAR(50) = RIGHT('0' + LTRIM(RIGHT(CONVERT(varchar, GETDATE(), 100), 7)), 7);
    DECLARE @FechaHoy DATE = GETDATE();

    -- Insertar la nueva cita (AtencionSolicitante)
    INSERT INTO [dbo].[AtencionSolicitante] (
        [CveSolicitante],
        [CveHorario],
        [Fecha],
        [CveOrigenAtencion],
        [CveEstatusCita],
        [CveUnOperativa],
        [CveUser],
        [CveTipoCita],
        [ChkEvento],
        [CveEvento],
        [FechaRegistro],
        [Hora],
        [CveExpediente],
        [CveUserCanalizo],
        [FechaCanalizado]
    )
    VALUES (
        @CveSolicitante,
        @CveHorario,
        @Fecha,
        @CveOrigenAtencion,
        @CveEstatusCita,
        @CveUnOperativa,
        @CveUser,
        @CveTipoCita,
        @ChkEvento,
        @CveEvento,
        @FechaHoy,
        @HoraActual,
        1, -- CveExpediente default
        @CveUserCanalizo,
        @FechaHoy
    );

    -- Obtener el ID generado
    SET @CveAtencion = SCOPE_IDENTITY();

    -- Insertar observaciones iniciales si fueron enviadas
    -- El autor de esta observación inicial es quien agendó/canalizó la cita (@CveUserCanalizo), no quien la atenderá
    IF @Observaciones IS NOT NULL AND RTRIM(LTRIM(@Observaciones)) <> ''
    BEGIN
        DECLARE @UserAutorObs INT = COALESCE(TRY_CAST(@CveUserCanalizo AS INT), @CveUser);

        INSERT INTO [dbo].[SolicitanteObservacion] (
            [CveAtencion],
            [CveSolicitante],
            [Fecha],
            [Hora],
            [Observacion],
            [CveUser],
            [CveEstatus]
        )
        VALUES (
            @CveAtencion,
            @CveSolicitante,
            @FechaHoy,
            @HoraActual,
            @Observaciones,
            @UserAutorObs,
            1 -- CveEstatus default
        );
    END
END;
GO

-- 2. Corrección histórica de observaciones creadas por canalizadores/call center que quedaron asociadas al consejero de atención
UPDATE o
SET o.CveUser = TRY_CAST(a.CveUserCanalizo AS INT)
FROM dbo.SolicitanteObservacion o
INNER JOIN dbo.AtencionSolicitante a ON o.CveAtencion = a.CveAtencion
WHERE a.CveUserCanalizo IS NOT NULL 
  AND LTRIM(RTRIM(a.CveUserCanalizo)) <> ''
  AND TRY_CAST(a.CveUserCanalizo AS INT) IS NOT NULL
  AND o.CveUser <> TRY_CAST(a.CveUserCanalizo AS INT)
  AND (
      o.Observacion LIKE '%CALL CENTER%' 
      OR o.Observacion LIKE '%ATENCIÓN CIUDADANA%' 
      OR o.Observacion LIKE '%ATENCION CIUDADANA%'
      OR o.Fecha = a.FechaCanalizado
  );
GO

-- 3. Actualizar sp_Buscador_Expediente para retornar ConsejeroGenerador, ConsejeroReporte y OrigenAtencion
ALTER PROCEDURE [dbo].[sp_Buscador_Expediente]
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
            -- Si la observación fue por canalización/call center y no tenía autor directo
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
    FROM AtencionSolicitante a
    LEFT JOIN SolicitanteObservacion o ON a.CveAtencion = o.CveAtencion
    LEFT JOIN CatEstatusCita c ON a.CveEstatusCita = c.CveEstatusCita
    LEFT JOIN CatOrigenCita orig ON a.CveOrigenAtencion = orig.CveOrigenCita
    LEFT JOIN Users uCita ON a.CveUser = uCita.CveUser
    LEFT JOIN Acceso_Web awCita ON uCita.user_name = awCita.UserName
    LEFT JOIN Users uSupCita ON uCita.CveConsejero = uSupCita.CveUser
    LEFT JOIN Acceso_Web awSupCita ON uSupCita.user_name = awSupCita.UserName
    LEFT JOIN Users uCan ON (uCan.CveUser = TRY_CAST(a.CveUserCanalizo AS INT) OR uCan.user_name = a.CveUserCanalizo)
    LEFT JOIN Acceso_Web awCan ON uCan.user_name = awCan.UserName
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
            'Personal SIVILAB'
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
                'Personal SIVILAB'
            )
        END AS ConsejeroReporte,
        NULL AS ConsejeroObservacion,
        COALESCE(
            NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
            uEnv.user_name,
            'Personal SIVILAB'
        ) AS ConsejeroGenerador,
        es.CveEnvio AS CveAtencion,
        es.CveVacante AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        NULL AS OrigenAtencion
    FROM EnvioSeguimiento es
    LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN Users uEnv ON es.CveUserEnvio = uEnv.CveUser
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
        NULL AS ConsejeroGenerador,
        CAST(NULL AS INT) AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        NULL AS OrigenAtencion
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
        ISNULL(bp.EvaluadorUser, 'Bolsa Digital') AS ConsejeroGenerador,
        CAST(NULL AS INT) AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        NULL AS OrigenAtencion
    FROM BuscadorPsicometria bp
    WHERE bp.CveSolicitante = @CveSolicitante

    ORDER BY Fecha DESC, FechaObservacion DESC;
END;
GO
