-- Script para crear/verificar la tabla dbo.IdiomaVac con todos sus campos de certificación
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'IdiomaVac')
BEGIN
    CREATE TABLE [dbo].[IdiomaVac] (
        [Id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [CveVacante] INT NOT NULL,
        [Idioma] NVARCHAR(100) NOT NULL,
        [Nivel] NVARCHAR(50) NOT NULL,
        [Certificacion] NVARCHAR(150) NULL,
        [UrlCertificacion] NVARCHAR(500) NULL,
        [FechaRegistro] DATETIME NOT NULL DEFAULT GETDATE(),
        CONSTRAINT [FK_IdiomaVac_Vacantes] FOREIGN KEY ([CveVacante]) REFERENCES [dbo].[Vacantes] ([CveVacante]) ON DELETE CASCADE
    );
    PRINT 'Tabla dbo.IdiomaVac creada exitosamente.';
END
ELSE
BEGIN
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'IdiomaVac' AND COLUMN_NAME = 'Idioma')
    BEGIN
        ALTER TABLE [dbo].[IdiomaVac] ADD [Idioma] NVARCHAR(100) NULL;
    END

    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'IdiomaVac' AND COLUMN_NAME = 'Nivel')
    BEGIN
        ALTER TABLE [dbo].[IdiomaVac] ADD [Nivel] NVARCHAR(50) NULL;
    END

    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'IdiomaVac' AND COLUMN_NAME = 'Certificacion')
    BEGIN
        ALTER TABLE [dbo].[IdiomaVac] ADD [Certificacion] NVARCHAR(150) NULL;
    END

    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'IdiomaVac' AND COLUMN_NAME = 'UrlCertificacion')
    BEGIN
        ALTER TABLE [dbo].[IdiomaVac] ADD [UrlCertificacion] NVARCHAR(500) NULL;
    END

    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'IdiomaVac' AND COLUMN_NAME = 'FechaRegistro')
    BEGIN
        ALTER TABLE [dbo].[IdiomaVac] ADD [FechaRegistro] DATETIME NOT NULL DEFAULT GETDATE();
    END

    PRINT 'Tabla dbo.IdiomaVac verificada y ajustada exitosamente.';
END
GO
