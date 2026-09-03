-- Script para expandir la columna Habilidades de Vacantes a NVARCHAR(MAX) eliminando restricciones DEFAULT previas
DECLARE @constraintName NVARCHAR(256);

SELECT @constraintName = dc.name
FROM sys.default_constraints dc
JOIN sys.columns c ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
WHERE dc.parent_object_id = OBJECT_ID(N'[dbo].[Vacantes]')
  AND c.name = N'Habilidades';

IF @constraintName IS NOT NULL
BEGIN
    EXEC('ALTER TABLE [dbo].[Vacantes] DROP CONSTRAINT [' + @constraintName + '];');
    PRINT 'Restricción DEFAULT ' + @constraintName + ' eliminada de Habilidades.';
END

ALTER TABLE [dbo].[Vacantes] ALTER COLUMN [Habilidades] NVARCHAR(MAX) NULL;
PRINT 'Columna Habilidades alterada exitosamente a NVARCHAR(MAX).';
GO
