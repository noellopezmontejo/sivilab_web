-- sprint60_tareas_validacion_buet_buzon.sql
-- Agregar Tareas "Validación BUET" y "Buzón SIVILAB" al Gestor de Tareas y Permisos

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'VALIDACION_BUET')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion)
    VALUES ('Validación BUET', 'VALIDACION_BUET', 'Permite el acceso al módulo de Validación BUET (certificación oficial de empresas, ofertas y candidatos)');
END
GO

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'BUZON_SIVILAB')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion)
    VALUES ('Buzón SIVILAB', 'BUZON_SIVILAB', 'Permite el acceso al Buzón SIVILAB (recepción, monitoreo y despacho de eventos con BUET)');
END
GO

-- Asignar por defecto al rol Administrador (Rol 1)
DECLARE @IdTareaValidacion INT;
SELECT @IdTareaValidacion = IdTarea FROM CatTareas WHERE ClaveUnica = 'VALIDACION_BUET';

IF @IdTareaValidacion IS NOT NULL AND NOT EXISTS (SELECT 1 FROM RolTareas WHERE IdRol = 1 AND IdTarea = @IdTareaValidacion)
BEGIN
    INSERT INTO RolTareas (IdRol, IdTarea) VALUES (1, @IdTareaValidacion);
END
GO

DECLARE @IdTareaBuzon INT;
SELECT @IdTareaBuzon = IdTarea FROM CatTareas WHERE ClaveUnica = 'BUZON_SIVILAB';

IF @IdTareaBuzon IS NOT NULL AND NOT EXISTS (SELECT 1 FROM RolTareas WHERE IdRol = 1 AND IdTarea = @IdTareaBuzon)
BEGIN
    INSERT INTO RolTareas (IdRol, IdTarea) VALUES (1, @IdTareaBuzon);
END
GO
