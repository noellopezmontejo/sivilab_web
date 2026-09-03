-- Script para agregar el campo Competencias a la tabla Vacantes
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'Competencias')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [Competencias] NVARCHAR(MAX) NULL;
    PRINT 'Columna Competencias agregada exitosamente a la tabla Vacantes.';
END
ELSE
BEGIN
    PRINT 'La columna Competencias ya existe en la tabla Vacantes.';
END
GO
