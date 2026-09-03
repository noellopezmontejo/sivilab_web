

/****** Object:  StoredProcedure [dbo].[sp_ActualizarCita]    Script Date: 01/09/2026 ******/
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
    @CveUnOperativa INT = NULL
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
        [CveUnOperativa] = COALESCE(@CveUnOperativa, [CveUnOperativa])
    WHERE 
        [CveAtencion] = @CveAtencion;

    -- Return updated record
    SELECT * FROM [dbo].[AtencionSolicitante] WHERE [CveAtencion] = @CveAtencion;
END
GO

/****** Object:  StoredProcedure [dbo].[sp_ActualizarObservacion]    Script Date: 01/09/2026 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE OR ALTER PROCEDURE [dbo].[sp_ActualizarObservacion]
    @CveObservacion INT,
    @Observacion NVARCHAR(MAX),
    @CveUserUltimo INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[SolicitanteObservacion]
    SET 
        [UltimoTexto] = CAST([Observacion] AS TEXT), -- Save previous text
        [Observacion] = @Observacion,
        [CveUserUltimo] = @CveUserUltimo
    WHERE 
        [CveObservacion] = @CveObservacion;

    -- Return updated record
    SELECT * FROM [dbo].[SolicitanteObservacion] WHERE [CveObservacion] = @CveObservacion;
END
GO
