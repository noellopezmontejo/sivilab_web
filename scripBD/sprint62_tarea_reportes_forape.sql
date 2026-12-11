-- sprint62_tarea_reportes_forape.sql
-- Agregar Tarea "Reportes FORAPE" al Gestor de Tareas y Permisos

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'REPORTES_FORAPE')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion)
    VALUES ('Reportes FORAPE', 'REPORTES_FORAPE', 'Permite el acceso al módulo y exportación del Cuaderno de Reportes FORAPE (DVIO)');
END
GO

-- Asignar por defecto al rol Administrador (Rol 1)
DECLARE @IdTareaForape INT;
SELECT @IdTareaForape = IdTarea FROM CatTareas WHERE ClaveUnica = 'REPORTES_FORAPE';

IF @IdTareaForape IS NOT NULL AND NOT EXISTS (SELECT 1 FROM RolTareas WHERE IdRol = 1 AND IdTarea = @IdTareaForape)
BEGIN
    INSERT INTO RolTareas (IdRol, IdTarea) VALUES (1, @IdTareaForape);
END
GO
