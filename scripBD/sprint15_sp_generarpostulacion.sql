CREATE OR ALTER PROCEDURE sp_GenerarPostulacion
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

    DECLARE @Vigencia DATE, @NoPlazas INT, @EstatusVacante INT;
    DECLARE @EnviosPermitidos INT = 3;
    DECLARE @EnviosActuales INT = 0;
    
    -- 1. Validar Vacante
    SELECT @Vigencia = Vigencia, @NoPlazas = ISNULL(NULLIF(NoPlazas, 0), 1), @EstatusVacante = Estatus
    FROM Vacantes 
    WHERE CveVacante = @CveVacante;

    IF @@ROWCOUNT = 0
    BEGIN
        SET @MensajeError = 'No existe un folio de vacante válido.';
        RETURN;
    END

    IF @EstatusVacante <> 1
    BEGIN
        IF @EstatusVacante = 9 SET @MensajeError = 'La vacante está en proceso, por lo tanto no puede realizar ningún envío.';
        ELSE IF @EstatusVacante = 3 SET @MensajeError = 'La vacante ya está rechazada, por lo tanto no puede realizar ningún envío.';
        ELSE IF @EstatusVacante = 4 SET @MensajeError = 'La vacante ya está colocada, por lo tanto no puede realizar ningún envío.';
        ELSE IF @EstatusVacante = 5 SET @MensajeError = 'La vacante está cancelada, por lo tanto no puede realizar ningún envío.';
        ELSE IF @EstatusVacante = 6 SET @MensajeError = 'La vacante ya está cancelada por otro medio, por lo tanto no puede realizar ningún envío.';
        ELSE IF @EstatusVacante = 7 SET @MensajeError = 'La vacante ya está colocada por otro medio, por lo tanto no puede realizar ningún envío.';
        ELSE SET @MensajeError = 'La vacante no está vigente.';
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

    -- 5. Validar Límites
    SELECT @EnviosActuales = COUNT(*) 
    FROM EnvioSeguimiento 
    WHERE CveVacante = @CveVacante;

    IF @EnviosActuales >= (@NoPlazas * @EnviosPermitidos)
    BEGIN
        SET @MensajeError = 'La vacante ya cuenta con el número máximo permitido de envíos.';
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
