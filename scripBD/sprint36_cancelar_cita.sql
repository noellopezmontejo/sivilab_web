USE [dbempleos]
GO

IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_ActualizarEstatusCita')
BEGIN
    DROP PROCEDURE [dbo].[sp_ActualizarEstatusCita];
END
GO

CREATE PROCEDURE [dbo].[sp_ActualizarEstatusCita]
    @CveAtencion INT,
    @CveEstatusCita INT,
    @Observaciones VARCHAR(MAX) = NULL,
    @CveUser INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @HoraActual VARCHAR(50) = RIGHT('0' + LTRIM(RIGHT(CONVERT(varchar, GETDATE(), 100), 7)), 7);
    DECLARE @FechaHoy DATE = GETDATE();
    DECLARE @CveSolicitante INT;

    -- Obtener el CveSolicitante de la cita actual
    SELECT @CveSolicitante = CveSolicitante
    FROM [dbo].[AtencionSolicitante]
    WHERE CveAtencion = @CveAtencion;

    IF @CveSolicitante IS NULL
    BEGIN
        RAISERROR ('La cita especificada no existe.', 16, 1);
        RETURN;
    END

    -- Actualizar el estatus de la cita
    UPDATE [dbo].[AtencionSolicitante]
    SET [CveEstatusCita] = @CveEstatusCita
    WHERE [CveAtencion] = @CveAtencion;

    -- Si hay observaciones (ej. motivo de cancelación), guardarlas en el historial
    IF @Observaciones IS NOT NULL AND RTRIM(LTRIM(@Observaciones)) <> ''
    BEGIN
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
            @CveUser,
            1 -- CveEstatus default
        );
    END
END
GO
