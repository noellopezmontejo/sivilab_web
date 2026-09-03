IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_CrearCita')
BEGIN
    DROP PROCEDURE [dbo].[sp_CrearCita];
END
GO

CREATE PROCEDURE [dbo].[sp_CrearCita]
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
        [CveExpediente]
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
        1 -- CveExpediente default
    );

    -- Obtener el ID generado
    SET @CveAtencion = SCOPE_IDENTITY();

    -- Insertar observaciones si fueron enviadas
    IF @Observaciones IS NOT NULL AND RTRIM(LTRIM(@Observaciones)) <> ''
    BEGIN
        INSERT INTO [dbo].[SolicitantesObservacion] (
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
            @CveUser,
            1 -- CveEstatus default
        );
    END
END
GO
