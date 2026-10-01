USE [dbempleos]
GO

IF OBJECT_ID('dbo.sp_GetKPIsDelAnio', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetKPIsDelAnio;
GO

CREATE PROCEDURE [dbo].[sp_GetKPIsDelAnio]
    @CveUnOperativa INT = NULL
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
    FROM dbo.Solicitante S
    WHERE MONTH(S.FechaRegistro) = MONTH(GETDATE()) AND YEAR(S.FechaRegistro) = YEAR(GETDATE())
      AND (@CveUnOperativa IS NULL OR S.CveUnOperativa = @CveUnOperativa);

    -- Vacantes registradas (Este mes)
    SELECT @VacantesTotal = COUNT(*)
    FROM dbo.Vacantes V
    WHERE MONTH(V.FechaRegistro) = MONTH(GETDATE()) AND YEAR(V.FechaRegistro) = YEAR(GETDATE())
      AND (@CveUnOperativa IS NULL OR V.CveUnOpertiva = @CveUnOperativa);

    SELECT @vacantes = COUNT(*) 
    FROM dbo.Vacantes V
    WHERE V.Estatus = 1 And V.Vigencia>=GETDATE() AND MONTH(V.FechaRegistro) = MONTH(GETDATE()) AND YEAR(V.FechaRegistro) = YEAR(GETDATE())
      AND (@CveUnOperativa IS NULL OR V.CveUnOpertiva = @CveUnOperativa);

    -- Postulados contratados (colocados exitosamente) en este mes vs Histrico
    SELECT @colocados = COUNT(ES.CveEnvio) 
    FROM dbo.EnvioSeguimiento ES
    LEFT JOIN dbo.Users U ON ES.CveConsejeroEnvio = U.user_name
    WHERE (ES.Status = 4 OR ES.Colocado = 'S') AND Month(ES.FechaEnvio) = Month(GETDATE()) AND YEAR(ES.FechaEnvio) = YEAR(GETDATE())
      AND (@CveUnOperativa IS NULL OR U.CveUnOperativa = @CveUnOperativa);

    SELECT @colocadosTotal = COUNT(ES.CveEnvio) 
    FROM dbo.EnvioSeguimiento ES
    LEFT JOIN dbo.Users U ON ES.CveConsejeroEnvio = U.user_name
    WHERE (ES.Status = 4 OR ES.Colocado = 'S')
      AND (@CveUnOperativa IS NULL OR U.CveUnOperativa = @CveUnOperativa);

    -- Atenciones completadas en consejera para el divisor de tasa (Mes Actual)
    SELECT @atenciones = COUNT(*) 
    FROM dbo.AtencionSolicitante A
    WHERE A.CveEstatusCita = 2 AND MONTH(A.Fecha) = MONTH(GETDATE()) AND YEAR(A.Fecha) = YEAR(GETDATE())
      AND (@CveUnOperativa IS NULL OR A.CveUnOperativa = @CveUnOperativa);

    -- Calcular tasa de colocacin del mes
    IF @atenciones > 0
    BEGIN
        SET @tasa = CAST((@colocados * 100.0) / @atenciones AS DECIMAL(5,2));
    END

    -- Demografa (Escolaridad - Histrico)
    DECLARE @demoBasica INT = 0;
    DECLARE @demoMedia INT = 0;
    DECLARE @demoSuperior INT = 0;

    SELECT 
        @demoBasica = ISNULL(SUM(CASE WHEN S.CveEscolaridad IN (1,2,3) THEN 1 ELSE 0 END), 0),
        @demoMedia = ISNULL(SUM(CASE WHEN S.CveEscolaridad IN (4,5) THEN 1 ELSE 0 END), 0),
        @demoSuperior = ISNULL(SUM(CASE WHEN S.CveEscolaridad IN (6,7,8) THEN 1 ELSE 0 END), 0)
    FROM dbo.Solicitante S
    WHERE (@CveUnOperativa IS NULL OR S.CveUnOperativa = @CveUnOperativa);

    -- Evolucin de colocaciones por mes (del ao en curso, este s se mantiene para la grǭfica de 12 meses)
    DECLARE @colEne INT = 0, @colFeb INT = 0, @colMar INT = 0, @colAbr INT = 0, @colMay INT = 0, @colJun INT = 0, @colJul INT = 0, @colAgo INT = 0, @colSep INT = 0, @colOct INT = 0, @colNov INT = 0, @colDic INT = 0;
    
    SELECT 
        @colEne = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 1 THEN 1 ELSE 0 END), 0),
        @colFeb = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 2 THEN 1 ELSE 0 END), 0),
        @colMar = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 3 THEN 1 ELSE 0 END), 0),
        @colAbr = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 4 THEN 1 ELSE 0 END), 0),
        @colMay = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 5 THEN 1 ELSE 0 END), 0),
        @colJun = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 6 THEN 1 ELSE 0 END), 0),
        @colJul = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 7 THEN 1 ELSE 0 END), 0),
        @colAgo = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 8 THEN 1 ELSE 0 END), 0),
        @colSep = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 9 THEN 1 ELSE 0 END), 0),
        @colOct = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 10 THEN 1 ELSE 0 END), 0),
        @colNov = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 11 THEN 1 ELSE 0 END), 0),
        @colDic = ISNULL(SUM(CASE WHEN MONTH(ES.FechaEnvio) = 12 THEN 1 ELSE 0 END), 0)
    FROM dbo.EnvioSeguimiento ES
    LEFT JOIN dbo.Users U ON ES.CveConsejeroEnvio = U.user_name
    WHERE (ES.Status = 4 OR ES.Colocado = 'S') AND YEAR(ES.FechaEnvio) = YEAR(GETDATE())
      AND (@CveUnOperativa IS NULL OR U.CveUnOperativa = @CveUnOperativa);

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
