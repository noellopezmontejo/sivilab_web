USE [dbempleos]
GO

ALTER PROCEDURE [dbo].[sp_GetKPIsDelAnio]
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @buscadores INT = 0;
    DECLARE @vacantes INT = 0;
    DECLARE @VacantesTotal INT=0;
    DECLARE @colocados INT = 0;
    DECLARE @colocadosTotal INT = 0;
    DECLARE @atenciones INT = 0;
    DECLARE @tasa DECIMAL(5,2) = 0.0;

    -- Buscadores registrados en el portal (Este mes)
    SELECT @buscadores = COUNT(*) 
    FROM dbo.Solicitante
    WHERE MONTH(FechaRegistro) = MONTH(GETDATE()) AND YEAR(FechaRegistro) = YEAR(GETDATE());

    -- Vacantes registradas (Este mes)
    SELECT @VacantesTotal = COUNT(*)
    FROM dbo.Vacantes
    WHERE MONTH(FechaRegistro) = MONTH(GETDATE()) AND YEAR(FechaRegistro) = YEAR(GETDATE());

    SELECT @vacantes = COUNT(*) 
    FROM dbo.Vacantes 
    WHERE Estatus = 1 And Vigencia>=GETDATE() AND MONTH(FechaRegistro) = MONTH(GETDATE()) AND YEAR(FechaRegistro) = YEAR(GETDATE());

    -- Postulados contratados (colocados exitosamente) en este mes vs Histórico
    SELECT @colocados = COUNT(*) 
    FROM dbo.EnvioSeguimiento 
    WHERE (Status = 4 OR Colocado = 'S') AND Month(FechaEnvio) = Month(GETDATE()) AND YEAR(FechaEnvio) = YEAR(GETDATE());

    SELECT @colocadosTotal = COUNT(*) 
    FROM dbo.EnvioSeguimiento 
    WHERE (Status = 4 OR Colocado = 'S');

    -- Atenciones completadas en consejería para el divisor de tasa (Mes Actual)
    SELECT @atenciones = COUNT(*) 
    FROM dbo.AtencionSolicitante 
    WHERE CveEstatusCita = 2 AND MONTH(Fecha) = MONTH(GETDATE()) AND YEAR(Fecha) = YEAR(GETDATE());

    -- Calcular tasa de colocación del mes
    IF @atenciones > 0
    BEGIN
        SET @tasa = CAST((@colocados * 100.0) / @atenciones AS DECIMAL(5,2));
    END

    -- Demografía (Escolaridad - Histórico)
    DECLARE @demoBasica INT = 0;
    DECLARE @demoMedia INT = 0;
    DECLARE @demoSuperior INT = 0;

    SELECT 
        @demoBasica = ISNULL(SUM(CASE WHEN CveEscolaridad IN (1,2,3) THEN 1 ELSE 0 END), 0),
        @demoMedia = ISNULL(SUM(CASE WHEN CveEscolaridad IN (4,5) THEN 1 ELSE 0 END), 0),
        @demoSuperior = ISNULL(SUM(CASE WHEN CveEscolaridad IN (6,7,8) THEN 1 ELSE 0 END), 0)
    FROM dbo.Solicitante;

    -- Evolución de colocaciones por mes (del año en curso, este sí se mantiene para la gráfica de 12 meses)
    DECLARE @colEne INT = 0, @colFeb INT = 0, @colMar INT = 0, @colAbr INT = 0, @colMay INT = 0, @colJun INT = 0, @colJul INT = 0, @colAgo INT = 0, @colSep INT = 0, @colOct INT = 0, @colNov INT = 0, @colDic INT = 0;
    
    SELECT 
        @colEne = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 1 THEN 1 ELSE 0 END), 0),
        @colFeb = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 2 THEN 1 ELSE 0 END), 0),
        @colMar = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 3 THEN 1 ELSE 0 END), 0),
        @colAbr = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 4 THEN 1 ELSE 0 END), 0),
        @colMay = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 5 THEN 1 ELSE 0 END), 0),
        @colJun = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 6 THEN 1 ELSE 0 END), 0),
        @colJul = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 7 THEN 1 ELSE 0 END), 0),
        @colAgo = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 8 THEN 1 ELSE 0 END), 0),
        @colSep = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 9 THEN 1 ELSE 0 END), 0),
        @colOct = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 10 THEN 1 ELSE 0 END), 0),
        @colNov = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 11 THEN 1 ELSE 0 END), 0),
        @colDic = ISNULL(SUM(CASE WHEN MONTH(FechaEnvio) = 12 THEN 1 ELSE 0 END), 0)
    FROM dbo.EnvioSeguimiento 
    WHERE (Status = 4 OR Colocado = 'S') AND YEAR(FechaEnvio) = YEAR(GETDATE());

    SELECT 
        @buscadores AS totalBuscadores,
		@VacantesTotal as totalVacantes,
        @vacantes AS totalVacantesActivas,
        @colocados AS totalColocadosMes,
		@colocados AS totalColocados,
        @tasa AS tasaColocacion,
		@demoBasica AS demoBasica,
        @demoMedia AS demoMedia,
        @demoSuperior AS demoSuperior,
        @colEne AS colEne,
        @colFeb AS colFeb,
        @colMar AS colMar,
        @colAbr AS colAbr,
        @colMay AS colMay,
        @colJun AS colJun,
        @colJul AS colJul,
        @colAgo AS colAgo,
        @colSep AS colSep,
        @colOct AS colOct,
        @colNov AS colNov,
        @colDic AS colDic;
END
GO
