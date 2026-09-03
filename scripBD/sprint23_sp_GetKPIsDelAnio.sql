ALTER PROCEDURE [dbo].[sp_GetKPIsDelAnio]
AS
BEGIN
    SET NOCOUNT ON;

     DECLARE @buscadores INT = 0;
    DECLARE @vacantes INT = 0;
	declare @VacantesTotal int=0;
    DECLARE @colocados INT = 0;
	 DECLARE @colocadosTotal INT = 0;
    DECLARE @atenciones INT = 0;
    DECLARE @tasa DECIMAL(5,2) = 0.0;

    -- Buscadores registrados en el portal del año en curso
    SELECT @buscadores = COUNT(*) 
    FROM dbo.Solicitante 
    WHERE YEAR(Fecha_Alta) = YEAR(GETDATE());

    -- Vacantes activas (estatus 1 = activas, según script kpi job)
	Select @VacantesTotal = COUNT(*)
	From dbo.Vacantes 
	Where YEAR(Fecha)=YEAR(GetDate());

    SELECT @vacantes = COUNT(*) 
    FROM dbo.Vacantes 
    WHERE Estatus = 1 And Vigencia>=GETDATE();

    -- Postulados contratados (colocados exitosamente) del año en curso
    SELECT @colocados = COUNT(*) 
    FROM dbo.EnvioSeguimiento 
    WHERE (Status = 4 OR Colocado = 'S') AND Month(FechaEnvio) = Month(GETDATE());

	SELECT @colocadosTotal = COUNT(*) 
    FROM dbo.EnvioSeguimiento 
    WHERE (Status = 4 OR Colocado = 'S') AND YEAR(FechaEnvio) = YEAR(GETDATE());


    -- Atenciones completadas en consejería para el divisor de tasa del año en curso
    SELECT @atenciones = COUNT(*) 
    FROM dbo.AtencionSolicitante 
    WHERE CveEstatusCita = 2 AND YEAR(Fecha) = YEAR(GETDATE());

    -- Calcular tasa de colocación
    IF @atenciones > 0
    BEGIN
        SET @tasa = CAST((@colocados * 100.0) / @atenciones AS DECIMAL(5,2));
    END

	 -- Demografía (Escolaridad)
    DECLARE @demoBasica INT = 0;
    DECLARE @demoMedia INT = 0;
    DECLARE @demoSuperior INT = 0;

    SELECT 
        @demoBasica = ISNULL(SUM(CASE WHEN CveEscolaridad IN (1,2,3) THEN 1 ELSE 0 END), 0),
        @demoMedia = ISNULL(SUM(CASE WHEN CveEscolaridad IN (4,5) THEN 1 ELSE 0 END), 0),
        @demoSuperior = ISNULL(SUM(CASE WHEN CveEscolaridad IN (6,7,8) THEN 1 ELSE 0 END), 0)
    FROM dbo.Solicitante
    WHERE YEAR(Fecha_Alta) = YEAR(GETDATE());

    -- Evolución de colocaciones por mes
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
		@colocadosTotal AS totalColocados,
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
