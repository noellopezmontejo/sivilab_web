-- sprint63_rol_gestion_osne.sql
-- Creación del Rol "Gestión de Información OSNE"

-- 1. Insertar en CatRoles
IF NOT EXISTS (SELECT 1 FROM CatRoles WHERE UPPER(Nombre) LIKE '%OSNE%')
BEGIN
    INSERT INTO CatRoles (Nombre) VALUES ('GESTION DE INFORMACION OSNE');
END
GO

-- 2. Insertar en Roles (para UsuariosAccesoWeb)
IF NOT EXISTS (SELECT 1 FROM Roles WHERE UPPER(Nombre) LIKE '%OSNE%')
BEGIN
    INSERT INTO Roles (Nombre) VALUES ('Gestion de Información OSNE');
END
GO

-- 3. Asignar tareas iniciales recomendadas (Reportes FORAPE y Ver Panel de Reportes)
DECLARE @IdRolOsne INT;
DECLARE @IdTareaForape INT;
DECLARE @IdTareaReportes INT;

SELECT @IdRolOsne = IdRol FROM CatRoles WHERE UPPER(Nombre) LIKE '%OSNE%';
SELECT @IdTareaForape = IdTarea FROM CatTareas WHERE ClaveUnica = 'REPORTES_FORAPE';
SELECT @IdTareaReportes = IdTarea FROM CatTareas WHERE ClaveUnica = 'VER_REPORTES';

IF @IdRolOsne IS NOT NULL AND @IdTareaForape IS NOT NULL
BEGIN
    EXEC sp_AsignarTareaRol @IdRol = @IdRolOsne, @IdTarea = @IdTareaForape;
END

IF @IdRolOsne IS NOT NULL AND @IdTareaReportes IS NOT NULL
BEGIN
    EXEC sp_AsignarTareaRol @IdRol = @IdRolOsne, @IdTarea = @IdTareaReportes;
END
GO
