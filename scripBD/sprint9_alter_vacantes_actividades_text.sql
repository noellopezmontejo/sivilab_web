-- Script para ampliar la columna Actividades en la tabla Vacantes a tipo TEXT / NVARCHAR(MAX)
IF EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Vacantes]') AND name = N'Actividades')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ALTER COLUMN [Actividades] NVARCHAR(MAX) NULL;
    PRINT 'Columna [Actividades] actualizada exitosamente a NVARCHAR(MAX).';
END
GO
