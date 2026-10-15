-- =======================================================
-- SPRINT 55: TAREA PARA MÓDULO DE ATENCIÓN CIUDADANA
-- 1. Inserción de Tarea:
--    - ATENCION_CIUDADANA: 'Módulo de Atención Ciudadana'
-- 2. Asignación inicial a roles correspondientes mediante sp_AsignarTareaRol:
--    - Rol 1: ADMINISTRADOR
--    - Rol 2: CONSEJERO DE EMPLEO Y CONCERTADO EMPRESARIAL
--    - Rol 3: CONSEJERO DE EMPLEO Y PERFILAMIENTO LABORAL
--    - Rol 4: CONSEJERO DE EMPLEO Y COORDINADOR DE OFICINA
--    - Rol 6: APOYO DE CONSEJERO DE EMPLEO (Servicio Social)
-- =======================================================

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'ATENCION_CIUDADANA')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion)
    VALUES ('Módulo de Atención Ciudadana', 'ATENCION_CIUDADANA', 'Permite el acceso y operación del módulo de atención ciudadana y seguimiento a memorándums');
END
GO

DECLARE @IdTareaAtencionCiudadana INT;
SELECT @IdTareaAtencionCiudadana = IdTarea FROM CatTareas WHERE ClaveUnica = 'ATENCION_CIUDADANA';

IF @IdTareaAtencionCiudadana IS NOT NULL
BEGIN
    -- Rol 1: ADMINISTRADOR
    EXEC sp_AsignarTareaRol @IdRol = 1, @IdTarea = @IdTareaAtencionCiudadana;
    
    -- Rol 2: CONSEJERO DE EMPLEO Y CONCERTADO EMPRESARIAL
    EXEC sp_AsignarTareaRol @IdRol = 2, @IdTarea = @IdTareaAtencionCiudadana;
    
    -- Rol 3: CONSEJERO DE EMPLEO Y PERFILAMIENTO LABORAL
    EXEC sp_AsignarTareaRol @IdRol = 3, @IdTarea = @IdTareaAtencionCiudadana;
    
    -- Rol 4: CONSEJERO DE EMPLEO Y COORDINADOR DE OFICINA
    EXEC sp_AsignarTareaRol @IdRol = 4, @IdTarea = @IdTareaAtencionCiudadana;
    
    -- Rol 6: APOYO DE CONSEJERO DE EMPLEO (Servicio Social)
    EXEC sp_AsignarTareaRol @IdRol = 6, @IdTarea = @IdTareaAtencionCiudadana;
END
GO
