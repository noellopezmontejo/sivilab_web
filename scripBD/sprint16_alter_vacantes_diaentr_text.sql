-- Script para expandir la columna DiaEntr de Vacantes a NVARCHAR(150) para permitir guardar todos los días seleccionados
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Vacantes' AND COLUMN_NAME = 'DiaEntr')
BEGIN
    ALTER TABLE [dbo].[Vacantes] ALTER COLUMN [DiaEntr] NVARCHAR(150) NULL;
    PRINT 'Columna DiaEntr alterada exitosamente a NVARCHAR(150).';
END
GO
