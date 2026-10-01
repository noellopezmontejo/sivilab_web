USE [dbempleos]
GO

IF OBJECT_ID('dbo.sp_GetConsejeroGamification', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetConsejeroGamification;
GO

CREATE PROCEDURE [dbo].[sp_GetConsejeroGamification]
    @Username NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Atenciones INT = 0;
    DECLARE @Vinculaciones INT = 0;
    DECLARE @Colocaciones INT = 0;
    DECLARE @ExpedientesPerfectos INT = 0;
    DECLARE @Puntos INT = 0;
    DECLARE @Nivel NVARCHAR(50) = 'Bronce';

    -- Calcular Atenciones (Mes Actual)
    SELECT @Atenciones = COUNT(*)
    FROM dbo.AtencionSolicitante
    WHERE Consejera = @Username AND MONTH(Fecha) = MONTH(GETDATE()) AND YEAR(Fecha) = YEAR(GETDATE());

    -- Calcular Vinculaciones (Enviados a Entrevista)
    SELECT @Vinculaciones = COUNT(*)
    FROM dbo.EnvioSeguimiento
    WHERE CveConsejeroEnvio = @Username AND MONTH(FechaEnvio) = MONTH(GETDATE()) AND YEAR(FechaEnvio) = YEAR(GETDATE());

    -- Calcular Colocaciones (Contratados)
    SELECT @Colocaciones = COUNT(*)
    FROM dbo.EnvioSeguimiento
    WHERE CveConsejeroEnvio = @Username AND (Status = 4 OR Colocado = 'S') AND MONTH(FechaEnvio) = MONTH(GETDATE()) AND YEAR(FechaEnvio) = YEAR(GETDATE());

    -- Calcular Expedientes Perfectos
    -- Consideramos "Perfecto" si tiene Rfc, Curp, Email, Escolaridad, Habilidades y FechaNac
    SELECT @ExpedientesPerfectos = COUNT(*)
    FROM dbo.Solicitante
    WHERE user_name = @Username AND MONTH(Fecha_Alta) = MONTH(GETDATE()) AND YEAR(Fecha_Alta) = YEAR(GETDATE())
      AND Rfc IS NOT NULL AND Curp IS NOT NULL AND Email IS NOT NULL AND CveEscolaridad IS NOT NULL AND Habilidades IS NOT NULL AND Fechanac IS NOT NULL;

    -- Calcular Puntos
    -- Atenciones: +5 pts
    -- Vinculaciones: +10 pts
    -- Expedientes Perfectos: +15 pts
    -- Colocaciones: +50 pts
    SET @Puntos = (@Atenciones * 5) + (@Vinculaciones * 10) + (@ExpedientesPerfectos * 15) + (@Colocaciones * 50);

    -- Determinar Nivel
    IF @Puntos >= 3001 SET @Nivel = 'Platino';
    ELSE IF @Puntos >= 1501 SET @Nivel = 'Oro';
    ELSE IF @Puntos >= 501 SET @Nivel = 'Plata';

    -- Determinar Badges (Booleanos)
    DECLARE @BadgeFrancotirador BIT = 0;
    DECLARE @BadgePerfilador BIT = 0;
    
    -- Francotirador: Tasa de efectividad > 60% (Colocados / Vinculados)
    IF @Vinculaciones > 0 AND (CAST(@Colocaciones AS FLOAT) / CAST(@Vinculaciones AS FLOAT)) > 0.60
    BEGIN
        SET @BadgeFrancotirador = 1;
    END

    -- Perfilador Estrella: > 10 expedientes perfectos
    IF @ExpedientesPerfectos >= 10
    BEGIN
        SET @BadgePerfilador = 1;
    END

    -- Retornar resultados
    SELECT 
        @Puntos AS PuntosActuales,
        @Nivel AS NivelActual,
        @Atenciones AS Atenciones,
        @Vinculaciones AS Vinculaciones,
        @Colocaciones AS Colocaciones,
        @ExpedientesPerfectos AS ExpedientesPerfectos,
        @BadgeFrancotirador AS BadgeFrancotirador,
        @BadgePerfilador AS BadgePerfilador;
END
GO


IF OBJECT_ID('dbo.sp_GetOficinaLeaderboard', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetOficinaLeaderboard;
GO

CREATE PROCEDURE [dbo].[sp_GetOficinaLeaderboard]
    @CveUnOperativa INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Calcular puntos de todos los consejeros en la oficina
    -- Hacemos una tabla temporal o CTE
    WITH ConsejerosStats AS (
        SELECT 
            U.user_name AS Username,
            U.nombre AS Nombre,
            (
                SELECT COUNT(*) FROM dbo.AtencionSolicitante A WHERE A.Consejera = U.user_name AND MONTH(A.Fecha) = MONTH(GETDATE()) AND YEAR(A.Fecha) = YEAR(GETDATE())
            ) * 5 AS PuntosAtencion,
            (
                SELECT COUNT(*) FROM dbo.EnvioSeguimiento E WHERE E.CveConsejeroEnvio = U.user_name AND MONTH(E.FechaEnvio) = MONTH(GETDATE()) AND YEAR(E.FechaEnvio) = YEAR(GETDATE())
            ) * 10 AS PuntosVinculacion,
            (
                SELECT COUNT(*) FROM dbo.EnvioSeguimiento E WHERE E.CveConsejeroEnvio = U.user_name AND (E.Status = 4 OR E.Colocado = 'S') AND MONTH(E.FechaEnvio) = MONTH(GETDATE()) AND YEAR(E.FechaEnvio) = YEAR(GETDATE())
            ) * 50 AS PuntosColocacion,
            (
                SELECT COUNT(*) FROM dbo.Solicitante S WHERE S.user_name = U.user_name AND MONTH(S.Fecha_Alta) = MONTH(GETDATE()) AND YEAR(S.Fecha_Alta) = YEAR(GETDATE())
                AND Rfc IS NOT NULL AND Curp IS NOT NULL AND Email IS NOT NULL AND CveEscolaridad IS NOT NULL AND Habilidades IS NOT NULL AND Fechanac IS NOT NULL
            ) * 15 AS PuntosExpediente
        FROM dbo.Users U
        WHERE U.CveUnOperativa = @CveUnOperativa AND U.Activo = 1
    )
    SELECT TOP 5
        Username,
        Nombre,
        (PuntosAtencion + PuntosVinculacion + PuntosColocacion + PuntosExpediente) AS PuntosTotales
    FROM ConsejerosStats
    ORDER BY PuntosTotales DESC, Nombre ASC;

END
GO
