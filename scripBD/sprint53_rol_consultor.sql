-- =======================================================
-- SPRINT 53: CREACIÓN DEL ROL CONSULTOR
-- 1. Inserción de 'CONSULTOR' en CatRoles (IdRol = 8)
-- 2. Inserción de 'Consultor' en Roles (Id = 1007)
-- 3. Asignación inicial de tareas mediante sp_AsignarTareaRol:
--    - VER_REPORTES
--    - REPORTE_ATENCION
-- =======================================================

-- 1. Insertar en CatRoles
IF NOT EXISTS (SELECT 1 FROM CatRoles WHERE UPPER(Nombre) = 'CONSULTOR')
BEGIN
    INSERT INTO CatRoles (Nombre) VALUES ('CONSULTOR');
END
GO

-- 2. Insertar en Roles
IF NOT EXISTS (SELECT 1 FROM Roles WHERE UPPER(Nombre) = 'CONSULTOR')
BEGIN
    INSERT INTO Roles (Nombre) VALUES ('Consultor');
END
GO

-- 3. Asignar tareas predeterminadas mediante Stored Procedure
DECLARE @IdRolConsultor INT;
DECLARE @IdTareaReportes INT;
DECLARE @IdTareaAtencion INT;

SELECT @IdRolConsultor = IdRol FROM CatRoles WHERE UPPER(Nombre) = 'CONSULTOR';
SELECT @IdTareaReportes = IdTarea FROM CatTareas WHERE ClaveUnica = 'VER_REPORTES';
SELECT @IdTareaAtencion = IdTarea FROM CatTareas WHERE ClaveUnica = 'REPORTE_ATENCION';

IF @IdRolConsultor IS NOT NULL AND @IdTareaReportes IS NOT NULL
BEGIN
    EXEC sp_AsignarTareaRol @IdRol = @IdRolConsultor, @IdTarea = @IdTareaReportes;
END

IF @IdRolConsultor IS NOT NULL AND @IdTareaAtencion IS NOT NULL
BEGIN
    EXEC sp_AsignarTareaRol @IdRol = @IdRolConsultor, @IdTarea = @IdTareaAtencion;
END
GO
