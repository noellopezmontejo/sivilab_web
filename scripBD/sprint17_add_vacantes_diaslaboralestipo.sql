-- Script para agregar la columna DiasLaboralesTipo a la tabla Vacantes
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'DiasLaboralesTipo')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [DiasLaboralesTipo] NVARCHAR(50) NULL;
    PRINT 'Columna DiasLaboralesTipo agregada exitosamente a la tabla Vacantes.';
END
ELSE
BEGIN
    PRINT 'La columna DiasLaboralesTipo ya existe en la tabla Vacantes.';
END
GO
