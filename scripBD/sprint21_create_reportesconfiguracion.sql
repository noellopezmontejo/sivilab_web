IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ReportesConfiguracion]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ReportesConfiguracion] (
        [Clave] NVARCHAR(50) NOT NULL PRIMARY KEY,
        [Nombre] NVARCHAR(150) NOT NULL,
        [UsaLogos] BIT NOT NULL DEFAULT 1
    );

    INSERT INTO [dbo].[ReportesConfiguracion] ([Clave], [Nombre], [UsaLogos])
    VALUES ('TALON_CONTROL', 'Talón de Control de Candidatos', 1);
END
GO
