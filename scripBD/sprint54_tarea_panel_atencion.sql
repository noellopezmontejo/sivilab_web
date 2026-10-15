-- =======================================================
-- SPRINT 54: TAREA PARA PANEL DE ATENCIÓN (BANDEJA DE CITAS)
-- 1. Inserción de Tarea:
--    - PANEL_ATENCION: 'Panel de Atención'
-- 2. Asignación inicial a roles correspondientes mediante sp_AsignarTareaRol:
--    - Rol 1: ADMINISTRADOR
--    - Rol 2: CONSEJERO DE EMPLEO Y CONCERTADO EMPRESARIAL
--    - Rol 3: CONSEJERO DE EMPLEO Y PERFILAMIENTO LABORAL
--    - Rol 4: CONSEJERO DE EMPLEO Y COORDINADOR DE OFICINA
--    - Rol 6: APOYO DE CONSEJERO DE EMPLEO (Servicio Social)
-- =======================================================

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'PANEL_ATENCION')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion)
    VALUES ('Panel de Atención', 'PANEL_ATENCION', 'Permite el acceso y operación del panel de atención ciudadana y bandeja de citas');
END
GO

DECLARE @IdTareaAtencion INT;
SELECT @IdTareaAtencion = IdTarea FROM CatTareas WHERE ClaveUnica = 'PANEL_ATENCION';

IF @IdTareaAtencion IS NOT NULL
BEGIN
    -- Rol 1: ADMINISTRADOR
    EXEC sp_AsignarTareaRol @IdRol = 1, @IdTarea = @IdTareaAtencion;
    
    -- Rol 2: CONSEJERO DE EMPLEO Y CONCERTADO EMPRESARIAL
    EXEC sp_AsignarTareaRol @IdRol = 2, @IdTarea = @IdTareaAtencion;
    
    -- Rol 3: CONSEJERO DE EMPLEO Y PERFILAMIENTO LABORAL
    EXEC sp_AsignarTareaRol @IdRol = 3, @IdTarea = @IdTareaAtencion;
    
    -- Rol 4: CONSEJERO DE EMPLEO Y COORDINADOR DE OFICINA
    EXEC sp_AsignarTareaRol @IdRol = 4, @IdTarea = @IdTareaAtencion;
    
    -- Rol 6: APOYO DE CONSEJERO DE EMPLEO (Servicio Social)
    EXEC sp_AsignarTareaRol @IdRol = 6, @IdTarea = @IdTareaAtencion;
END
GO
