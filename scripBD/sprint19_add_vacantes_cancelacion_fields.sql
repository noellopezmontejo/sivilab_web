-- Script para agregar campos de cancelación a la tabla Vacantes
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'FechaCancelacion')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [FechaCancelacion] DATETIME NULL;
    PRINT 'Columna FechaCancelacion agregada exitosamente a la tabla Vacantes.';
END

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'UsuarioCancelacion')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [UsuarioCancelacion] NVARCHAR(150) NULL;
    PRINT 'Columna UsuarioCancelacion agregada exitosamente a la tabla Vacantes.';
END

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'MotivoCancelacion')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [MotivoCancelacion] NVARCHAR(MAX) NULL;
    PRINT 'Columna MotivoCancelacion agregada exitosamente a la tabla Vacantes.';
END
GO
