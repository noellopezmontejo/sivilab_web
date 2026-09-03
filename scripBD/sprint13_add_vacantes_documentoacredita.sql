-- Script para agregar el campo DocumentoAcredita a la tabla Vacantes
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'DocumentoAcredita')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ADD [DocumentoAcredita] NVARCHAR(100) NULL;
    PRINT 'Columna DocumentoAcredita agregada exitosamente a la tabla Vacantes.';
END
ELSE
BEGIN
    PRINT 'La columna DocumentoAcredita ya existe en la tabla Vacantes.';
END
GO
