-- Script para agregar el campo ResumenOferta a la tabla Vacantes
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'ResumenOferta')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [ResumenOferta] NVARCHAR(MAX) NULL;
    PRINT 'Columna ResumenOferta agregada exitosamente a la tabla Vacantes.';
END
ELSE
BEGIN
    PRINT 'La columna ResumenOferta ya existe en la tabla Vacantes.';
END
GO
