-- ==============================================================================
-- Sprint 72: Solución definitiva a bloqueos y timeouts entre sp_Consejeros_GetCitas y sp_CrearCita
-- ==============================================================================
USE [dbempleos];
GO

-- 1. Índice cubriente en SolicitanteObservacion para evitar Table Scan de 183k+ filas por cada cita
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes 
    WHERE object_id = OBJECT_ID('dbo.SolicitanteObservacion') 
      AND name = 'IX_SolicitanteObservacion_CveAtencion_Fecha'
)
BEGIN
    CREATE NONCLUSTERED INDEX [IX_SolicitanteObservacion_CveAtencion_Fecha]
    ON [dbo].[SolicitanteObservacion] ([CveAtencion] ASC, [Fecha] DESC, [CveObservacion] DESC)
    INCLUDE ([Observacion]);
END
GO

-- 2. Índices de apoyo en AtencionSolicitante para filtros por solicitante y consejero
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes 
    WHERE object_id = OBJECT_ID('dbo.AtencionSolicitante') 
      AND name = 'IX_AtencionSolicitante_CveSolicitante_Fecha'
)
BEGIN
    CREATE NONCLUSTERED INDEX [IX_AtencionSolicitante_CveSolicitante_Fecha]
    ON [dbo].[AtencionSolicitante] ([CveSolicitante] ASC, [Fecha] DESC, [CveAtencion] DESC);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes 
    WHERE object_id = OBJECT_ID('dbo.AtencionSolicitante') 
      AND name = 'IX_AtencionSolicitante_CveUser_Fecha'
)
BEGIN
    CREATE NONCLUSTERED INDEX [IX_AtencionSolicitante_CveUser_Fecha]
    ON [dbo].[AtencionSolicitante] ([CveUser] ASC, [Fecha] DESC, [CveAtencion] DESC);
END
GO

-- 3. Optimizar sp_Consejeros_GetCitas con OPTION (RECOMPILE) y lectura sin bloqueos en la subconsulta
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

        -- Consejero Asignado
        uCons.CveUser AS ConsejeroId,
        ISNULL(uCons.Nombre, ISNULL(uCons.user_name, '')) AS ConsejeroNombre,
        ISNULL(uCons.Email, '') AS ConsejeroEmail,

        -- Quien Realizó la Cita (CveUserCanalizo)
        uCan.CveUser AS CreadoPorId,
        ISNULL(uCan.Nombre, ISNULL(uCan.user_name, RTRIM(LTRIM(a.CveUserCanalizo)))) AS CreadoPorNombre,
        ISNULL(uCan.user_name, '') AS CreadoPorUserName,
        ISNULL(uCan.Email, '') AS CreadoPorEmail,
        ISNULL(uCan.Rol, '') AS CreadoPorRol,

        -- Observación más reciente (usa IX_SolicitanteObservacion_CveAtencion_Fecha)
        (
            SELECT TOP 1 so.Observacion 
            FROM dbo.SolicitanteObservacion so WITH (NOLOCK)
            WHERE so.CveAtencion = a.CveAtencion 
            ORDER BY so.Fecha DESC, so.CveObservacion DESC
        ) AS Observaciones
    FROM dbo.AtencionSolicitante a WITH (NOLOCK)
    LEFT JOIN dbo.Solicitante s WITH (NOLOCK) ON s.CveSolicitante = a.CveSolicitante
    LEFT JOIN dbo.Users uCons WITH (NOLOCK) ON uCons.CveUser = a.CveUser
    LEFT JOIN dbo.Users uCan WITH (NOLOCK) ON CAST(uCan.CveUser AS NVARCHAR(10)) = RTRIM(LTRIM(a.CveUserCanalizo))
    WHERE 
        (@CveSolicitante IS NULL OR @CveSolicitante = 0 OR a.CveSolicitante = @CveSolicitante)
        AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR a.CveUnOperativa = @CveUnOperativa)
        AND (@CveConsejero IS NULL OR @CveConsejero = 0 OR a.CveUser = @CveConsejero)
        AND (@FechaInicio IS NULL OR a.Fecha >= @FechaInicio)
        AND (@FechaFin IS NULL OR a.Fecha <= @FechaFin)
    ORDER BY a.Fecha DESC, a.CveAtencion DESC
    OPTION (RECOMPILE);
END
GO
