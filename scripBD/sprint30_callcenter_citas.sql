USE [dbempleos];
GO

IF OBJECT_ID('dbo.SP_GetCallCenterCitasList', 'P') IS NOT NULL
    DROP PROCEDURE dbo.SP_GetCallCenterCitasList;
GO

CREATE PROCEDURE dbo.SP_GetCallCenterCitasList
    @ConsejeroCapturaId INT = NULL,
    @ConsejeroCanalizadoId INT = NULL,
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Si no se proporcionan fechas, por defecto buscará las de hoy
    IF @FechaInicio IS NULL SET @FechaInicio = CAST(GETDATE() AS DATE);
    IF @FechaFin IS NULL SET @FechaFin = CAST(GETDATE() AS DATE);
    
    SELECT 
        c.CveAtencion AS CitaId,
        c.Fecha AS FechaCita,
        c.CveHorario AS HorarioId,
        c.CveEstatusCita AS Estatus,
        '' AS Observaciones,
        s.CveSolicitante AS SolicitanteId,
        ISNULL(s.Nombre, '') + ' ' + ISNULL(s.Paterno, '') + ' ' + ISNULL(s.Materno, '') AS SolicitanteNombre,
        s.Curp,
        u_captura.CveUser AS ConsejeroCapturaId,
        u_captura.Nombre AS ConsejeroCapturaNombre,
        u_canalizado.CveUser AS ConsejeroCanalizadoId,
        u_canalizado.Nombre AS ConsejeroCanalizadoNombre,
        ce.Descripcion AS EstatusNombre,
        ch.Horario
    FROM AtencionSolicitante c
    INNER JOIN Solicitante s ON c.CveSolicitante = s.CveSolicitante
    LEFT JOIN Users u_captura ON c.CveUserCanalizo = u_captura.CveUser
    LEFT JOIN Users u_canalizado ON c.CveUser = u_canalizado.CveUser
    LEFT JOIN CatEstatusCita ce ON c.CveEstatusCita = ce.CveEstatusCita
    LEFT JOIN CatHorarios ch ON c.CveHorario = ch.CveHorario
    WHERE c.CveUserCanalizo IS NOT NULL 
      AND c.CveUserCanalizo > 0
      AND CAST(c.Fecha AS DATE) >= @FechaInicio
      AND CAST(c.Fecha AS DATE) <= @FechaFin
      AND (@ConsejeroCapturaId IS NULL OR @ConsejeroCapturaId = 0 OR c.CveUserCanalizo = @ConsejeroCapturaId)
      AND (@ConsejeroCanalizadoId IS NULL OR @ConsejeroCanalizadoId = 0 OR c.CveUser = @ConsejeroCanalizadoId)
    ORDER BY c.Fecha DESC, c.CveAtencion DESC;
END
GO
