-- Script para crear/verificar la tabla MatchingScores con la ponderación oficial del 100%
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'MatchingScores')
BEGIN
    CREATE TABLE [dbo].[MatchingScores] (
        [Id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [IdSolicitud] INT NOT NULL,
        [IdVacante] INT NOT NULL,
        [ScorePuesto] DECIMAL(5,2) NOT NULL DEFAULT 0.0,
        [ScoreOcupacion] DECIMAL(5,2) NOT NULL DEFAULT 0.0,
        [ScoreExperiencia] DECIMAL(5,2) NOT NULL DEFAULT 0.0,
        [ScoreActividades] DECIMAL(5,2) NOT NULL DEFAULT 0.0,
        [ScoreCompetencias] DECIMAL(5,2) NOT NULL DEFAULT 0.0,
        [ScoreEscolaridad] DECIMAL(5,2) NOT NULL DEFAULT 0.0,
        [ScoreTotal] DECIMAL(5,2) NOT NULL DEFAULT 0.0,
        [FechaCalculo] DATETIME NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Tabla dbo.MatchingScores creada exitosamente.';
END
ELSE
BEGIN
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'MatchingScores' AND COLUMN_NAME = 'ScoreOcupacion')
    BEGIN
        ALTER TABLE [dbo].[MatchingScores] ADD [ScoreOcupacion] DECIMAL(5,2) NOT NULL DEFAULT 0.0;
    END

    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'MatchingScores' AND COLUMN_NAME = 'ScoreExperiencia')
    BEGIN
        ALTER TABLE [dbo].[MatchingScores] ADD [ScoreExperiencia] DECIMAL(5,2) NOT NULL DEFAULT 0.0;
    END

    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'MatchingScores' AND COLUMN_NAME = 'ScoreActividades')
    BEGIN
        ALTER TABLE [dbo].[MatchingScores] ADD [ScoreActividades] DECIMAL(5,2) NOT NULL DEFAULT 0.0;
    END

    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'MatchingScores' AND COLUMN_NAME = 'ScoreCompetencias')
    BEGIN
        ALTER TABLE [dbo].[MatchingScores] ADD [ScoreCompetencias] DECIMAL(5,2) NOT NULL DEFAULT 0.0;
    END

    PRINT 'Tabla dbo.MatchingScores verificada y ajustada exitosamente.';
END
GO
