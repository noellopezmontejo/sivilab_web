-- ==========================================================================================
-- SPRINT 57: STORED PROCEDURES DE NOTIFICACIONES Y RECORDATORIO DE ATENCIÓN SIVILAB
-- Descripción:
--   1. Procedimiento dbo.sp_ObtenerNotificacionesConsejero: Consulta las notificaciones
--      del usuario/consejero mediante SP.
--   2. Procedimiento dbo.sp_MarcarNotificacionLeida: Marca una notificación como atendida/leída.
--   3. Procedimiento dbo.sp_ObtenerResumenNotificaciones: Actualizado para contabilizar
--      también notificaciones directas no leídas y alimentar el recordatorio de bienvenida.
-- ==========================================================================================

-- ------------------------------------------------------------------------------------------
-- 1. PROCEDIMIENTO: sp_ObtenerNotificacionesConsejero
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_ObtenerNotificacionesConsejero', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_ObtenerNotificacionesConsejero;
GO

CREATE PROCEDURE dbo.sp_ObtenerNotificacionesConsejero
    @CveUser INT,
    @Top INT = 50
AS
BEGIN
    SET NOCOUNT ON;

    IF @Top IS NULL OR @Top <= 0 SET @Top = 50;
    IF @Top > 200 SET @Top = 200;

    SELECT TOP (@Top)
        Id,
        CveUser,
        Mensaje,
        Fecha,
        Leida,
        Enlace
    FROM dbo.NotificacionConsejero
    WHERE CveUser = @CveUser
    ORDER BY Fecha DESC;
END;
GO

-- ------------------------------------------------------------------------------------------
-- 2. PROCEDIMIENTO: sp_MarcarNotificacionLeida
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_MarcarNotificacionLeida', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_MarcarNotificacionLeida;
GO

CREATE PROCEDURE dbo.sp_MarcarNotificacionLeida
    @Id INT,
    @CveUser INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.NotificacionConsejero
    SET Leida = 1
    WHERE Id = @Id
      AND (@CveUser IS NULL OR CveUser = @CveUser);

    SELECT @@ROWCOUNT AS FilasAfectadas;
END;
GO

-- ------------------------------------------------------------------------------------------
-- 3. PROCEDIMIENTO ACTUALIZADO: sp_ObtenerResumenNotificaciones
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_ObtenerResumenNotificaciones', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_ObtenerResumenNotificaciones;
GO

CREATE PROCEDURE dbo.sp_ObtenerResumenNotificaciones
    @CveUser INT = NULL,
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Hoy DATE = CAST(GETDATE() AS DATE);
    DECLARE @UserName VARCHAR(100) = NULL;

    -- Si no se indican fechas, por default se toma el mes en curso
    IF @FechaInicio IS NULL
        SET @FechaInicio = DATEFROMPARTS(YEAR(@Hoy), MONTH(@Hoy), 1);
    IF @FechaFin IS NULL
        SET @FechaFin = EOMONTH(@Hoy);

    IF @CveUser IS NOT NULL AND @CveUser > 0
    BEGIN
        SELECT TOP 1 @UserName = user_name FROM Users WHERE CveUser = @CveUser;
    END

    -- 1. Citas Vencidas no atendidas en el periodo
    DECLARE @CitasVencidas INT = 0;
    SELECT @CitasVencidas = COUNT(1)
    FROM AtencionSolicitante a
    WHERE CAST(a.Fecha AS DATE) < @Hoy
      AND CAST(a.Fecha AS DATE) >= @FechaInicio
      AND CAST(a.Fecha AS DATE) <= @FechaFin
      AND a.CveEstatusCita = 1
      AND (@CveUser IS NULL OR a.CveUser = @CveUser OR (@UserName IS NOT NULL AND a.Consejera = @UserName));

    -- 2. Postulaciones sin seguimiento (> 5 días) enviadas en el periodo
    DECLARE @PostulacionesSinSeg INT = 0;
    SELECT @PostulacionesSinSeg = COUNT(1)
    FROM EnvioSeguimiento e
    WHERE CAST(e.FechaEnvio AS DATE) >= @FechaInicio
      AND CAST(e.FechaEnvio AS DATE) <= @FechaFin
      AND e.FechaEnvio <= DATEADD(DAY, -5, @Hoy)
      AND (e.FechaSeg IS NULL AND e.FechaCol IS NULL AND e.FechaRechazo IS NULL AND e.FechaCancelado IS NULL)
      AND (e.Colocado IS NULL OR e.Colocado = 0)
      AND (e.Rechazado IS NULL OR e.Rechazado = 0)
      AND (e.Cancelado IS NULL OR e.Cancelado = 0)
      AND (@CveUser IS NULL OR e.CveConsejeroEnvio2 = @CveUser OR (@UserName IS NOT NULL AND e.CveConsejeroEnvio = @UserName));

    -- 3. Ofertas activas vigentes sin postulaciones en el periodo
    DECLARE @OfertasSinPostulantes INT = 0;
    SELECT @OfertasSinPostulantes = COUNT(1)
    FROM Vacantes v
    WHERE v.Estatus = 1
      AND v.Vigencia >= @Hoy
      AND CAST(v.Vigencia AS DATE) >= @FechaInicio
      AND CAST(v.Vigencia AS DATE) <= @FechaFin
      AND NOT EXISTS (SELECT 1 FROM EnvioSeguimiento e WHERE e.CveVacante = v.CveVacante)
      AND (@UserName IS NULL OR v.user_name = @UserName);

    -- 4. Baterías psicométricas registradas en el periodo
    DECLARE @PsicometriaCount INT = 0;
    SELECT @PsicometriaCount = COUNT(DISTINCT CveSolicitante)
    FROM BuscadorPsicometria p
    WHERE CAST(p.FechaRegistro AS DATE) >= @FechaInicio
      AND CAST(p.FechaRegistro AS DATE) <= @FechaFin
      AND (@UserName IS NULL OR p.EvaluadorUser = @UserName);

    -- 5. Notificaciones directas no leídas del consejero
    DECLARE @NotificacionesNoLeidas INT = 0;
    IF @CveUser IS NOT NULL AND @CveUser > 0
    BEGIN
        SELECT @NotificacionesNoLeidas = COUNT(1)
        FROM dbo.NotificacionConsejero
        WHERE CveUser = @CveUser AND Leida = 0;
    END

    SELECT 
        @CitasVencidas AS CitasVencidas,
        @PostulacionesSinSeg AS PostulacionesSinSeg,
        @OfertasSinPostulantes AS OfertasSinPostulantes,
        @PsicometriaCount AS PsicometriaCount,
        @NotificacionesNoLeidas AS NotificacionesNoLeidas,
        (@CitasVencidas + @PostulacionesSinSeg + @OfertasSinPostulantes + @NotificacionesNoLeidas) AS TotalAlertas;
END;
GO
