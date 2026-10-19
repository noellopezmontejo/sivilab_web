-- sprint59_tarea_call_center.sql
-- Agregar Tarea "Panel de Call Center" y asegurar "Atención Ciudadana" en CatTareas

-- 1. Actualizar nombres limpios en CatTareas
UPDATE CatTareas 
SET Nombre = 'Atención Ciudadana', 
    Descripcion = 'Permite el acceso y operación del módulo de atención ciudadana y seguimiento a memorándums' 
WHERE ClaveUnica = 'ATENCION_CIUDADANA';

UPDATE CatTareas 
SET Nombre = 'Panel de Atención', 
    Descripcion = 'Permite el acceso y operación del panel de atención ciudadana y bandeja de citas' 
WHERE ClaveUnica = 'PANEL_ATENCION';

-- 2. Insertar nueva tarea "Panel de Call Center" si no existe
IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'PANEL_CALL_CENTER')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion)
    VALUES ('Panel de Call Center', 'PANEL_CALL_CENTER', 'Permite el acceso y operación del panel de Call Center y gestión de prospectos');
END
GO

-- 3. Asignar por defecto a Administrador (Rol 1) y Consejero Call Center (Rol 5)
DECLARE @IdTareaCallCenter INT;
SELECT @IdTareaCallCenter = IdTarea FROM CatTareas WHERE ClaveUnica = 'PANEL_CALL_CENTER';

IF @IdTareaCallCenter IS NOT NULL
BEGIN
    -- Administrador
    IF NOT EXISTS (SELECT 1 FROM RolTareas WHERE IdRol = 1 AND IdTarea = @IdTareaCallCenter)
        INSERT INTO RolTareas (IdRol, IdTarea) VALUES (1, @IdTareaCallCenter);
        
    -- Consejero de Empleo Call Center
    IF NOT EXISTS (SELECT 1 FROM RolTareas WHERE IdRol = 5 AND IdTarea = @IdTareaCallCenter)
        INSERT INTO RolTareas (IdRol, IdTarea) VALUES (5, @IdTareaCallCenter);
END
GO

-- 4. Verificar asignación de ATENCION_CIUDADANA para Admin (Rol 1)
DECLARE @IdTareaAtencion INT;
SELECT @IdTareaAtencion = IdTarea FROM CatTareas WHERE ClaveUnica = 'ATENCION_CIUDADANA';

IF @IdTareaAtencion IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM RolTareas WHERE IdRol = 1 AND IdTarea = @IdTareaAtencion)
        INSERT INTO RolTareas (IdRol, IdTarea) VALUES (1, @IdTareaAtencion);
END
GO
