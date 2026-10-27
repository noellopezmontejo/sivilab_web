-- ==============================================================================
-- Sprint 62: Registro de Llamadas Realizadas como Atención Libre desde Call Center
-- ==============================================================================

USE [dbempleos];
GO

-- 1. Stored Procedure para registrar la llamada como Atención Libre con su Origen
IF OBJECT_ID('dbo.sp_CallCenter_RegistrarLlamadaExpediente', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_CallCenter_RegistrarLlamadaExpediente;
GO

CREATE PROCEDURE dbo.sp_CallCenter_RegistrarLlamadaExpediente
    @UsuarioId INT,
    @SolicitanteId INT,
    @IdResultadoInteraccion INT = 1,     -- 1: No Contestó, 2: Buzón, 3: Núm equivocado, 4: Volver a llamar, 5: No interesado, 6: Contactado
    @CveOrigenAtencion INT = 4,          -- 4: LLAMADA SALIENTE, 3: LLAMADA ENTRANTE, 1: PRESENCIAL, 2: VIRTUAL
    @DuracionMinutos INT = NULL,
    @Observaciones VARCHAR(MAX),
    @CveAtencion INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @FechaHoy DATE = CAST(GETDATE() AS DATE);
    DECLARE @HoraActual VARCHAR(50) = RIGHT('0' + LTRIM(RIGHT(CONVERT(varchar, GETDATE(), 100), 7)), 7);
    
    -- Determinar Unidad Operativa del usuario
    DECLARE @CveUnOperativa INT = NULL;
    SELECT @CveUnOperativa = CveUnOperativa FROM dbo.Users WHERE CveUser = @UsuarioId;
    IF @CveUnOperativa IS NULL SET @CveUnOperativa = 1;

    -- Obtener la descripción del resultado de la interacción
    DECLARE @ResultadoDesc VARCHAR(150) = 'No Contestó';
    SELECT @ResultadoDesc = Descripcion 
    FROM dbo.Cat_ResultadoInteraccion 
    WHERE IdResultadoInteraccion = @IdResultadoInteraccion;

    -- Determinar Estatus de la Cita / Atención
    -- CatEstatusCita: 1: Activa, 2: Atendida, 3: Cancelada, 4: En Espera, 5: No se presentó, 6: No contesto la llamada
    DECLARE @CveEstatusCita INT = 2; -- Por defecto Atendida
    IF @IdResultadoInteraccion IN (1, 2)
        SET @CveEstatusCita = 6; -- 'No contesto la llamada'
    ELSE IF @IdResultadoInteraccion = 3
        SET @CveEstatusCita = 3; -- 'Cancelada / Inválido'
    ELSE
        SET @CveEstatusCita = 2; -- 'Atendida'

    -- 1. Insertar la Atención Libre en AtencionSolicitante
    INSERT INTO dbo.AtencionSolicitante (
        CveSolicitante,
        CveHorario,
        Fecha,
        CveOrigenAtencion,
        CveEstatusCita,
        CveUnOperativa,
        CveUser,
        CveTipoCita,
        ChkEvento,
        CveEvento,
        FechaRegistro,
        Hora,
        CveExpediente,
        CveUserCanalizo,
        FechaCanalizado
    )
    VALUES (
        @SolicitanteId,
        1,
        @FechaHoy,
        @CveOrigenAtencion,
        @CveEstatusCita,
        @CveUnOperativa,
        @UsuarioId,
        10, -- 10 = CALL CENTER en CatTipoCita
        0,
        NULL,
        @FechaHoy,
        @HoraActual,
        1,
        NULL,
        NULL
    );

    SET @CveAtencion = SCOPE_IDENTITY();

    -- 2. Insertar Observación anclada a la Atención generada
    DECLARE @TextoObsFinal VARCHAR(MAX);
    SET @TextoObsFinal = CONCAT('[LLAMADA CALL CENTER - ', ISNULL(@ResultadoDesc, 'Contacto'), ']: ', ISNULL(@Observaciones, 'Sin observaciones registradas'));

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
        @SolicitanteId,
        @FechaHoy,
        @HoraActual,
        @TextoObsFinal,
        @UsuarioId,
        1
    );

    -- 3. Registrar en CallCenterLlamadas para auditoría y estadísticas
    INSERT INTO dbo.CallCenterLlamadas (
        UsuarioId,
        TipoAtencion,
        SolicitanteId,
        CitaId,
        VacanteId,
        DuracionMinutos,
        Observaciones,
        FechaRegistro
    )
    VALUES (
        @UsuarioId,
        'Gestión Expediente - Sin Cita',
        @SolicitanteId,
        @CveAtencion,
        NULL,
        @DuracionMinutos,
        @TextoObsFinal,
        GETDATE()
    );

    -- 4. Si el candidato proviene de un prospecto de Call Center, registrar también su interacción
    DECLARE @IdProspecto INT = NULL;
    SELECT TOP 1 @IdProspecto = IdProspecto 
    FROM dbo.CallCenter_Prospectos 
    WHERE IdBuscadorConvertido = @SolicitanteId;

    IF @IdProspecto IS NOT NULL
    BEGIN
        INSERT INTO dbo.CallCenter_Interacciones (
            IdProspecto,
            IdConsejero,
            IdResultadoInteraccion,
            Observaciones,
            FechaHora
        )
        VALUES (
            @IdProspecto,
            @UsuarioId,
            @IdResultadoInteraccion,
            @TextoObsFinal,
            GETDATE()
        );
    END

    SELECT 
        @CveAtencion AS CveAtencion,
        @CveEstatusCita AS CveEstatusCita,
        @ResultadoDesc AS ResultadoDesc,
        'Llamada registrada exitosamente como atención libre' AS Mensaje;
END
GO

-- 2. Actualizar sp_GetExpedienteBuscador para devolver OrigenAtencion
CREATE OR ALTER PROCEDURE [dbo].[sp_GetExpedienteBuscador]
    @CveSolicitante INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        CASE 
            WHEN a.CveTipoCita = 10 OR a.CveOrigenAtencion IN (3, 4) THEN 'LLAMADA'
            ELSE 'CITA'
        END AS Tipo,
        a.Fecha AS Fecha,
        ISNULL(o.Observacion, 'Cita/Atención registrada sin observaciones') AS Descripcion,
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
        COALESCE(
            NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
            NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
            uEnv.user_name,
            'Personal SIVILAB'
        ) AS ConsejeroReporte,
        NULL AS ConsejeroObservacion,
        CAST(NULL AS INT) AS CveAtencion,
        v.CveVacante AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        NULL AS OrigenAtencion
    FROM EnvioCandidato es
    LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN Empresas e ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN Users uEnv ON es.CveUser = uEnv.CveUser
    LEFT JOIN Acceso_Web awEnv ON uEnv.user_name = awEnv.UserName
    WHERE es.CveSolicitante = @CveSolicitante

    UNION ALL

    SELECT 
        'EVENTO' AS Tipo,
        eds.Fecha AS Fecha,
        'Inscripción a Evento: ' + ISNULL(ev.Descripcion, 'Evento Institucional') AS Descripcion,
        'Inscrito' AS Estatus,
        NULL AS FechaEnvio,
        NULL AS FechaColocacion,
        NULL AS FechaRechazo,
        NULL AS PuestoOfrecido,
        CAST(NULL AS DECIMAL(18,2)) AS Sueldo,
        NULL AS EmpresaNombre,
        NULL AS EmpresaRFC,
        ISNULL(uEvt.Nombre, 'Personal SIVILAB') AS ConsejeroCita,
        ISNULL(uEvt.Nombre, 'Personal SIVILAB') AS ConsejeroReporte,
        NULL AS ConsejeroObservacion,
        CAST(NULL AS INT) AS CveAtencion,
        CAST(NULL AS INT) AS CveVacante,
        CAST(NULL AS DATETIME) AS FechaObservacion,
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        NULL AS OrigenAtencion
    FROM EventoDetalleSolicitante eds
    LEFT JOIN Eventos ev ON eds.CveEvento = ev.CveEvento
    LEFT JOIN Users uEvt ON eds.CveUser = uEvt.CveUser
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
        CAST(NULL AS VARCHAR(50)) AS HoraObservacion,
        NULL AS OrigenAtencion
    FROM BuscadorPsicometria bp
    WHERE bp.CveSolicitante = @CveSolicitante
    
    ORDER BY Fecha DESC, FechaObservacion DESC;
END
GO
