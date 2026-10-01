/****** Object:  StoredProcedure [dbo].[sp_ActualizarCita]    Script Date: 10/09/2026 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE OR ALTER PROCEDURE [dbo].[sp_ActualizarCita]
    @CveAtencion INT,
    @Fecha DATE,
    @CveTipoCita INT,
    @CveOrigenAtencion INT = NULL,
    @CveEstatusCita INT = NULL,
    @CveUser INT = NULL,
    @CveUnOperativa INT = NULL,
    @CveSolicitante INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[AtencionSolicitante]
    SET 
        [Fecha] = @Fecha,
        [CveTipoCita] = @CveTipoCita,
        [CveOrigenAtencion] = COALESCE(@CveOrigenAtencion, [CveOrigenAtencion]),
        [CveEstatusCita] = COALESCE(@CveEstatusCita, [CveEstatusCita]),
        [CveUser] = COALESCE(@CveUser, [CveUser]),
        [CveUnOperativa] = COALESCE(@CveUnOperativa, [CveUnOperativa]),
        [CveSolicitante] = COALESCE(@CveSolicitante, [CveSolicitante])
    WHERE 
        [CveAtencion] = @CveAtencion;

    -- Return updated record
    SELECT * FROM [dbo].[AtencionSolicitante] WHERE [CveAtencion] = @CveAtencion;
END
GO
