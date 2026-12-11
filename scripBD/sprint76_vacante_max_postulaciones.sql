-- ==============================================================================
-- Sprint 76: Máximo de Postulaciones configurable por Oferta de Empleo
-- ==============================================================================
USE [dbempleos];
GO

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'dbo'
      AND TABLE_NAME = 'Vacantes'
      AND COLUMN_NAME = 'MaxPostulaciones'
)
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [MaxPostulaciones] INT NULL;
END
GO

CREATE OR ALTER PROCEDURE [dbo].[sp_GenerarPostulacion]
    @CveSolicitante INT,
    @CveVacante INT,
    @CveUser INT,
    @NombreUsuario NVARCHAR(100) = NULL,
    @CveEnvio INT OUTPUT,
    @MensajeError NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @MensajeError = '';
    SET @CveEnvio = 0;

    DECLARE @Vigencia DATE, @NoPlazas INT, @EstatusVacante INT, @PublicarBUE BIT, @MaxPostulaciones INT;
    DECLARE @EnviosPermitidos INT = 3;
    DECLARE @EnviosActuales INT = 0;
    DECLARE @LimiteEnvios INT = 3;
    
    -- 1. Validar Vacante
    SELECT @Vigencia = Vigencia,
           @NoPlazas = ISNULL(NULLIF(NoPlazas, 0), 1),
           @EstatusVacante = Estatus,
           @PublicarBUE = ISNULL(PublicarBUE, 0),
           @MaxPostulaciones = MaxPostulaciones
    FROM Vacantes 
    WHERE CveVacante = @CveVacante;

    IF @@ROWCOUNT = 0
    BEGIN
        SET @MensajeError = 'No existe un folio de vacante válido.';
        RETURN;
    END

    -- Permitir canalización cuando la oferta está certificada (8 = BUET, 7 = Solo Colocación, 9 = Bolsa Interna) o PublicarBUE = 1
    IF @EstatusVacante NOT IN (1, 7, 8, 9) AND @PublicarBUE = 0
    BEGIN
        IF @EstatusVacante = 3 SET @MensajeError = 'La vacante está cancelada, por lo tanto no puede realizar ningún envío.';
        ELSE IF @EstatusVacante = 4 SET @MensajeError = 'La vacante ya está colocada o vencida, por lo tanto no puede realizar ningún envío.';
        ELSE IF @EstatusVacante = 5 SET @MensajeError = 'La vacante está cancelada, por lo tanto no puede realizar ningún envío.';
        ELSE IF @EstatusVacante = 6 SET @MensajeError = 'La vacante ya está cancelada por otro medio, por lo tanto no puede realizar ningún envío.';
        ELSE SET @MensajeError = 'La vacante no está vigente o certificada para recibir postulaciones.';
        RETURN;
    END

    IF @Vigencia < CAST(GETDATE() AS DATE)
    BEGIN
        SET @MensajeError = 'Esta vacante ya no se encuentra vigente (su fecha ha expirado). No es posible realizar el envío.';
        RETURN;
    END

    IF @NoPlazas <= 0
    BEGIN
        SET @MensajeError = 'Esta vacante no cuenta con plazas disponibles. No es posible realizar el envío.';
        RETURN;
    END

    -- 2. Validar Cita Activa
    DECLARE @CveAtencion INT = 0;
    DECLARE @CveTipoCita INT = 0;
    
    SELECT TOP 1 @CveAtencion = CveAtencion, @CveTipoCita = ISNULL(CveTipoCita, 1)
    FROM AtencionSolicitante
    WHERE CveSolicitante = @CveSolicitante
      AND CAST(Fecha AS DATE) = CAST(GETDATE() AS DATE)
      AND CveEstatusCita IN (1, 2)
    ORDER BY CveAtencion DESC;

    IF @CveAtencion = 0
    BEGIN
        INSERT INTO AtencionSolicitante (
            CveSolicitante, CveUser, Consejera, Fecha, FechaRegistro, Hora, CveEstatusCita, CveTipoCita, CveExpediente
        )
        VALUES (
            @CveSolicitante, ISNULL(@CveUser, 1), ISNULL(@NombreUsuario, 'Consejero Sivilab'),
            CAST(GETDATE() AS DATE), CAST(GETDATE() AS DATE), CONVERT(VARCHAR(8), GETDATE(), 108), 2, 1, 1
        );
        SET @CveAtencion = SCOPE_IDENTITY();
        SET @CveTipoCita = 1;
    END

    -- 3. Validar Solicitud Activa
    DECLARE @CveSolicitud INT = 0;
    SELECT TOP 1 @CveSolicitud = CveSolicitud
    FROM Solicitudes
    WHERE CveSolicitante = @CveSolicitante AND Estatus IN (1);

    IF @CveSolicitud = 0
    BEGIN
        SET @MensajeError = 'El buscador no cuenta con una solicitud de trabajo activa. Por favor, genere una solicitud de trabajo antes de postularlo.';
        RETURN;
    END

    -- 4. Validar Duplicidad
    SELECT TOP 1 @CveEnvio = CveEnvio 
    FROM EnvioSeguimiento 
    WHERE CveSolicitante = @CveSolicitante AND CveVacante = @CveVacante;

    IF @CveEnvio > 0
    BEGIN
        SET @MensajeError = 'DUPLICADO';
        RETURN;
    END

    -- 5. Validar Límites (usa MaxPostulaciones configurado en la oferta si es > 0; de lo contrario 3 por plaza)
    SET @LimiteEnvios = CASE 
        WHEN @MaxPostulaciones IS NOT NULL AND @MaxPostulaciones > 0 THEN @MaxPostulaciones
        ELSE (@NoPlazas * @EnviosPermitidos)
    END;

    SELECT @EnviosActuales = COUNT(*) 
    FROM EnvioSeguimiento 
    WHERE CveVacante = @CveVacante;

    IF @EnviosActuales >= @LimiteEnvios
    BEGIN
        SET @MensajeError = CONCAT('La vacante alcanzó el máximo permitido de postulaciones (', @EnviosActuales, ' / ', @LimiteEnvios, '). Puedes ampliar el límite editando la oferta.');
        RETURN;
    END

    -- 6. Insertar EnvioSeguimiento
    BEGIN TRY
        INSERT INTO EnvioSeguimiento (
            CveVacante, CveSolicitante, CveOcupacion, CveUserEnvio, CveConsejeroEnvio, 
            CveSolicitud, TipoEnvio, FechaEnvio, Status, Bloqueo, CveConsejeroEnvio2, CveAtencion
        ) 
        VALUES(
            @CveVacante, @CveSolicitante, NULL, @CveUser, @NombreUsuario, 
            @CveSolicitud, @CveTipoCita, GETDATE(), 2, 0, @CveUser, @CveAtencion
        );

        SET @CveEnvio = SCOPE_IDENTITY();
        
    END TRY
    BEGIN CATCH
        SET @MensajeError = ERROR_MESSAGE();
        SET @CveEnvio = 0;
    END CATCH
END
GO
