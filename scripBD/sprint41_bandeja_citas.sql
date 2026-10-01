USE [dbempleos];
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ==============================================================================
-- 1. Actualizar sp_CrearCita para registrar CveUserCanalizo y FechaCanalizado
-- ==============================================================================
CREATE OR ALTER PROCEDURE [dbo].[sp_CrearCita]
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

    -- Insertar observaciones si fueron enviadas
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

-- ==============================================================================
-- 2. Procedimiento para consultar Bandeja de Citas con Consejero y Quien Realizó
-- ==============================================================================
CREATE OR ALTER PROCEDURE [dbo].[sp_Consejeros_GetCitas]
    @CveUnOperativa INT = NULL,
    @CveConsejero INT = NULL,
    @CveSolicitante INT = NULL,
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        a.CveAtencion AS Id,
        CONVERT(VARCHAR(10), a.Fecha, 120) AS Fecha,
        ISNULL(a.Hora, CASE 
            WHEN a.CveHorario = 1 THEN '09:30 AM'
            WHEN a.CveHorario = 2 THEN '11:00 AM'
            WHEN a.CveHorario = 3 THEN '01:00 PM'
            ELSE '10:00 AM'
        END) AS Hora,
        CASE WHEN a.CveOrigenAtencion = 1 THEN 'Primera Orientación' ELSE 'Seguimiento' END AS TipoCita,
        CASE 
            WHEN a.CveEstatusCita = 1 THEN 'Pendiente'
            WHEN a.CveEstatusCita = 2 THEN 'Atendido'
            WHEN a.CveEstatusCita = 3 THEN 'Cancelado'
            ELSE 'Pendiente'
        END AS Estatus,
        a.CveUnOperativa,
        a.CveTipoCita,
        a.CveOrigenAtencion,
        a.CveEstatusCita,
        a.ChkEvento,
        a.CveEvento,
        CONVERT(VARCHAR(10), a.FechaCanalizado, 120) AS FechaCanalizado,
        RTRIM(LTRIM(a.CveUserCanalizo)) AS CveUserCanalizo,
        
        -- Buscador / Solicitante
        s.CveSolicitante AS BuscadorId,
        ISNULL(s.Nombre, '') AS BuscadorNombre,
        ISNULL(s.Paterno, '') AS BuscadorPaterno,
        ISNULL(s.Materno, '') AS BuscadorMaterno,
        ISNULL(s.Curp, '') AS BuscadorCurp,
        
        -- Consejero Asignado (a quien se asignó la cita)
        uCons.CveUser AS ConsejeroId,
        ISNULL(uCons.Nombre, ISNULL(uCons.user_name, '')) AS ConsejeroNombre,
        ISNULL(uCons.Email, '') AS ConsejeroEmail,
        
        -- Quien Realizó la Cita (CveUserCanalizo)
        uCan.CveUser AS CreadoPorId,
        ISNULL(uCan.Nombre, ISNULL(uCan.user_name, RTRIM(LTRIM(a.CveUserCanalizo)))) AS CreadoPorNombre,
        ISNULL(uCan.user_name, '') AS CreadoPorUserName,
        ISNULL(uCan.Email, '') AS CreadoPorEmail,
        ISNULL(uCan.Rol, '') AS CreadoPorRol,
        
        -- Observación más reciente
        (
            SELECT TOP 1 so.Observacion 
            FROM SolicitanteObservacion so 
            WHERE so.CveAtencion = a.CveAtencion 
            ORDER BY so.Fecha DESC, so.CveObservacion DESC
        ) AS Observaciones

    FROM AtencionSolicitante a
    LEFT JOIN Solicitante s ON s.CveSolicitante = a.CveSolicitante
    LEFT JOIN Users uCons ON uCons.CveUser = a.CveUser
    LEFT JOIN Users uCan ON CAST(uCan.CveUser AS NVARCHAR(10)) = RTRIM(LTRIM(a.CveUserCanalizo))
    WHERE 
        (@CveSolicitante IS NULL OR @CveSolicitante = 0 OR a.CveSolicitante = @CveSolicitante)
        AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR a.CveUnOperativa = @CveUnOperativa)
        AND (@CveConsejero IS NULL OR @CveConsejero = 0 OR a.CveUser = @CveConsejero)
        AND (@FechaInicio IS NULL OR a.Fecha >= @FechaInicio)
        AND (@FechaFin IS NULL OR a.Fecha <= @FechaFin)
    ORDER BY a.Fecha DESC, a.CveAtencion DESC;
END
GO
