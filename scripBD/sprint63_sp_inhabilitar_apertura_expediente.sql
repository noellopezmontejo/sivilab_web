-- =========================================================================================
-- Sprint 63: Stored Procedures para Inhabilitar Candidato y Apertura de Expediente
-- Base de Datos: dbempleos / SIVILAB_A
-- Descripción: Permite inhabilitar el expediente de un candidato cuando no desea seguir recibiendo
--              el servicio (para concluir seguimiento y evitar llamadas innecesarias) y
--              proporciona el proceso formal de Apertura de Expediente para reactivar el servicio.
-- =========================================================================================

-- 1. Procedimiento para Inhabilitar Candidato / Suspender Seguimiento
CREATE OR ALTER PROCEDURE [dbo].[sp_InhabilitarExpediente]
    @CveSolicitante INT,
    @Motivo VARCHAR(500),
    @Observaciones NVARCHAR(MAX) = NULL,
    @CveOrigenAtencion INT = 4, -- 4 = LLAMADA SALIENTE, 10 = CALL CENTER, 1 = PRESENCIAL
    @CveUser INT = NULL,
    @CveAtencion INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @TextoDetalle NVARCHAR(MAX);
        SET @TextoDetalle = '[INHABILITACIÓN DE EXPEDIENTE - NO DESEA SEGUIMIENTO]: ' + ISNULL(@Motivo, 'Candidato no desea continuar recibiendo el servicio.');
        IF @Observaciones IS NOT NULL AND LTRIM(RTRIM(@Observaciones)) <> ''
        BEGIN
            SET @TextoDetalle = @TextoDetalle + ' | ' + LTRIM(RTRIM(@Observaciones));
        END

        -- 1. Inhabilitar Solicitante (StatusAlta es INT: 1=Activo, 0=Inactivo)
        UPDATE dbo.Solicitante
        SET Estatus = 'I',
            StatusAlta = 0
        WHERE CveSolicitante = @CveSolicitante;

        -- 2. Cerrar solicitudes activas de empleo
        UPDATE dbo.Solicitudes
        SET Estatus = 2, -- Cerrada/Inactiva
            FechaCierre = GETDATE(),
            NotasCierre = @TextoDetalle
        WHERE CveSolicitante = @CveSolicitante AND (Estatus = 1 OR Estatus IS NULL);

        -- 3. Cancelar citas pendientes en AtencionSolicitante
        UPDATE dbo.AtencionSolicitante
        SET CveEstatusCita = 3 -- Cancelada
        WHERE CveSolicitante = @CveSolicitante AND CveEstatusCita IN (1, 4);

        -- 4. Obtener Unidad Operativa del usuario
        DECLARE @CveUnOperativa INT = 1;
        IF @CveUser IS NOT NULL
        BEGIN
            SELECT @CveUnOperativa = ISNULL(CveUnOperativa, 1) FROM dbo.Users WHERE CveUser = @CveUser;
        END

        -- 5. Registrar Atención de Inhabilitación en AtencionSolicitante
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
            CveUserCanalizo
        ) VALUES (
            @CveSolicitante,
            1,
            CAST(GETDATE() AS DATE),
            ISNULL(@CveOrigenAtencion, 4),
            3, -- Cancelada / Inhabilitada
            @CveUnOperativa,
            @CveUser,
            10, -- Call Center / Consejería
            0,
            NULL,
            NULL
        );

        SET @CveAtencion = SCOPE_IDENTITY();

        -- 6. Registrar Observación detallada
        INSERT INTO dbo.SolicitanteObservacion (
            CveAtencion,
            Fecha,
            Hora,
            CveUser,
            Observacion,
            CveUserUltimo
        ) VALUES (
            @CveAtencion,
            CAST(GETDATE() AS DATE),
            CONVERT(VARCHAR(5), GETDATE(), 108),
            @CveUser,
            @TextoDetalle,
            @CveUser
        );

        COMMIT TRANSACTION;

        SELECT 
            1 AS Success,
            'Expediente inhabilitado correctamente. Se concluyó el seguimiento del candidato.' AS Message,
            @CveSolicitante AS CveSolicitante,
            @CveAtencion AS CveAtencion;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        DECLARE @ErrorMessage NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrorMessage, 16, 1);
    END CATCH
END;
GO

-- 2. Procedimiento para Apertura de Expediente / Reactivación de Servicio
CREATE OR ALTER PROCEDURE [dbo].[sp_AperturaExpediente]
    @CveSolicitante INT,
    @Motivo VARCHAR(500),
    @Observaciones NVARCHAR(MAX) = NULL,
    @CveOrigenAtencion INT = 1, -- 1 = PRESENCIAL, 3 = LLAMADA ENTRANTE, 4 = LLAMADA SALIENTE
    @CveUser INT = NULL,
    @ReactivarSolicitud BIT = 1,
    @PuestoSol VARCHAR(200) = NULL,
    @Salario DECIMAL(18,2) = NULL,
    @CveAtencion INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @TextoDetalle NVARCHAR(MAX);
        SET @TextoDetalle = '[APERTURA DE EXPEDIENTE / REACTIVACIÓN DE SERVICIO]: ' + ISNULL(@Motivo, 'Candidato solicita reapertura y vinculación laboral activa.');
        IF @Observaciones IS NOT NULL AND LTRIM(RTRIM(@Observaciones)) <> ''
        BEGIN
            SET @TextoDetalle = @TextoDetalle + ' | ' + LTRIM(RTRIM(@Observaciones));
        END

        -- 1. Reactivar Solicitante (StatusAlta es INT: 1=Activo, 0=Inactivo)
        UPDATE dbo.Solicitante
        SET Estatus = 'A',
            StatusAlta = 1
        WHERE CveSolicitante = @CveSolicitante;

        -- 2. Reactivar o Crear Solicitud de Empleo Activa
        IF @ReactivarSolicitud = 1
        BEGIN
            DECLARE @UltimaSolicitud INT = NULL;
            SELECT TOP 1 @UltimaSolicitud = CveSolicitud 
            FROM dbo.Solicitudes 
            WHERE CveSolicitante = @CveSolicitante 
            ORDER BY CveSolicitud DESC;

            IF @UltimaSolicitud IS NOT NULL
            BEGIN
                UPDATE dbo.Solicitudes
                SET Estatus = 1, -- Activa
                    FechaSolicitud = GETDATE(),
                    FechaCierre = NULL,
                    NotasCierre = NULL,
                    PuestoSol = CASE WHEN @PuestoSol IS NOT NULL AND LTRIM(RTRIM(@PuestoSol)) <> '' THEN @PuestoSol ELSE PuestoSol END,
                    Salario = CASE WHEN @Salario IS NOT NULL AND @Salario > 0 THEN @Salario ELSE Salario END
                WHERE CveSolicitud = @UltimaSolicitud;
            END
            ELSE
            BEGIN
                INSERT INTO dbo.Solicitudes (
                    CveSolicitante,
                    FechaSolicitud,
                    FechaRegistro,
                    PuestoSol,
                    Salario,
                    Estatus
                ) VALUES (
                    @CveSolicitante,
                    GETDATE(),
                    GETDATE(),
                    ISNULL(@PuestoSol, 'Búsqueda General de Empleo'),
                    ISNULL(@Salario, 0),
                    1
                );
            END
        END

        -- 3. Obtener Unidad Operativa del usuario
        DECLARE @CveUnOperativa INT = 1;
        IF @CveUser IS NOT NULL
        BEGIN
            SELECT @CveUnOperativa = ISNULL(CveUnOperativa, 1) FROM dbo.Users WHERE CveUser = @CveUser;
        END

        -- 4. Registrar Atención de Apertura en AtencionSolicitante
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
            CveUserCanalizo
        ) VALUES (
            @CveSolicitante,
            1,
            CAST(GETDATE() AS DATE),
            ISNULL(@CveOrigenAtencion, 1),
            2, -- Atendida
            @CveUnOperativa,
            @CveUser,
            1, -- Consejería / Atención
            0,
            NULL,
            NULL
        );

        SET @CveAtencion = SCOPE_IDENTITY();

        -- 5. Registrar Observación detallada de Apertura
        INSERT INTO dbo.SolicitanteObservacion (
            CveAtencion,
            Fecha,
            Hora,
            CveUser,
            Observacion,
            CveUserUltimo
        ) VALUES (
            @CveAtencion,
            CAST(GETDATE() AS DATE),
            CONVERT(VARCHAR(5), GETDATE(), 108),
            @CveUser,
            @TextoDetalle,
            @CveUser
        );

        COMMIT TRANSACTION;

        SELECT 
            1 AS Success,
            'Apertura de expediente completada con éxito. El candidato se encuentra activo nuevamente.' AS Message,
            @CveSolicitante AS CveSolicitante,
            @CveAtencion AS CveAtencion;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        DECLARE @ErrorMessage NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrorMessage, 16, 1);
    END CATCH
END;
GO
