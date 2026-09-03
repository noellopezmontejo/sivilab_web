-- Script para agregar la columna AclaracionesHorario a la tabla Vacantes
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'AclaracionesHorario')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [AclaracionesHorario] NVARCHAR(MAX) NULL;
    PRINT 'Columna AclaracionesHorario agregada exitosamente a la tabla Vacantes.';
END
ELSE
BEGIN
    PRINT 'La columna AclaracionesHorario ya existe en la tabla Vacantes.';
END
GO
