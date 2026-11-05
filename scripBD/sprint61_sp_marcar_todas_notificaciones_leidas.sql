-- ==========================================================================================
-- SPRINT 61: MARCAR TODAS LAS NOTIFICACIONES COMO LEÍDAS
-- Procedimiento dbo.sp_MarcarTodasNotificacionesLeidas
-- ==========================================================================================
IF OBJECT_ID('dbo.sp_MarcarTodasNotificacionesLeidas', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_MarcarTodasNotificacionesLeidas;
GO

CREATE PROCEDURE dbo.sp_MarcarTodasNotificacionesLeidas
    @CveUser INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.NotificacionConsejero
    SET Leida = 1
    WHERE CveUser = @CveUser
      AND (Leida = 0 OR Leida IS NULL);

    SELECT @@ROWCOUNT AS FilasAfectadas;
END;
GO
