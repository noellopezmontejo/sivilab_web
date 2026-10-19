USE [dbempleos];
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'sp_Consejeros_GetCitas')
    DROP PROCEDURE [dbo].[sp_Consejeros_GetCitas];
GO

CREATE PROCEDURE [dbo].[sp_Consejeros_GetCitas]
    @CveUnOperativa INT = NULL,
    @CveConsejero INT = NULL,
    @CveSolicitante INT = NULL,
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @SoloCanalizadas BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    CREATE TABLE #CitasFiltradas (
        CveAtencion INT PRIMARY KEY
    );

    INSERT INTO #CitasFiltradas (CveAtencion)
    SELECT a.CveAtencion
    FROM AtencionSolicitante a
    LEFT JOIN Users uCan ON CAST(uCan.CveUser AS NVARCHAR(10)) = RTRIM(LTRIM(a.CveUserCanalizo))
    WHERE 
        (@CveSolicitante IS NULL OR @CveSolicitante = 0 OR a.CveSolicitante = @CveSolicitante)
        AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR a.CveUnOperativa = @CveUnOperativa)
        AND (
            @CveConsejero IS NULL OR @CveConsejero = 0 
            OR (
                (@SoloCanalizadas = 1 AND (LTRIM(RTRIM(a.CveUserCanalizo)) = CAST(@CveConsejero AS VARCHAR(50)) OR uCan.CveUser = @CveConsejero))
                OR (@SoloCanalizadas = 0 AND (
                    a.CveUser = @CveConsejero 
                    OR LTRIM(RTRIM(a.CveUserCanalizo)) = CAST(@CveConsejero AS VARCHAR(50)) 
                    OR uCan.CveUser = @CveConsejero
                ))
            )
        )
        AND (@FechaInicio IS NULL OR a.Fecha >= @FechaInicio)
        AND (@FechaFin IS NULL OR a.Fecha <= @FechaFin);

    -- 1. Resultado principal de Citas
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

    FROM #CitasFiltradas f
    INNER JOIN AtencionSolicitante a ON a.CveAtencion = f.CveAtencion
    LEFT JOIN Solicitante s ON s.CveSolicitante = a.CveSolicitante
    LEFT JOIN Users uCons ON uCons.CveUser = a.CveUser
    LEFT JOIN Users uCan ON CAST(uCan.CveUser AS NVARCHAR(10)) = RTRIM(LTRIM(a.CveUserCanalizo))
    ORDER BY a.Fecha DESC, a.CveAtencion DESC;

    -- 2. Observaciones detalladas para modal de expediente
    SELECT 
        so.CveAtencion,
        so.CveObservacion AS Id,
        CONVERT(VARCHAR(10), so.Fecha, 120) AS Fecha,
        so.Observacion AS Texto,
        so.CveUser
    FROM SolicitanteObservacion so
    INNER JOIN #CitasFiltradas f ON f.CveAtencion = so.CveAtencion
    ORDER BY so.Fecha DESC, so.CveObservacion DESC;

    DROP TABLE #CitasFiltradas;
END
GO
