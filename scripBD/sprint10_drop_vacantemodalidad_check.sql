-- Script para eliminar restricciones CHECK restrictivas en VacanteModalidad
DECLARE @chkName NVARCHAR(256);
SELECT @chkName = name FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID(N'[dbo].[VacanteModalidad]');
IF @chkName IS NOT NULL
BEGIN
    EXEC('ALTER TABLE [dbo].[VacanteModalidad] DROP CONSTRAINT [' + @chkName + '];');
    PRINT 'Restricción CHECK eliminada exitosamente de VacanteModalidad.';
END
ELSE
BEGIN
    PRINT 'No se encontró restricción CHECK en VacanteModalidad.';
END
GO
