-- 1. Agregar columna ImagenUrl a Eventos
IF NOT EXISTS (
    SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Eventos' 
    AND COLUMN_NAME = 'ImagenUrl'
)
BEGIN
    ALTER TABLE Eventos ADD ImagenUrl VARCHAR(500) NULL;
    PRINT 'Columna ImagenUrl agregada a Eventos.';
END
ELSE
BEGIN
    PRINT 'La columna ImagenUrl ya existe en Eventos.';
END
GO

-- 2. Insertar Tareas
IF NOT EXISTS (SELECT 1 FROM Tareas WHERE Clave = 'GESTION_EVENTOS')
BEGIN
    INSERT INTO Tareas (Clave, Nombre, Modulo) 
    VALUES ('GESTION_EVENTOS', 'Gestión de Eventos', 'Eventos');
    PRINT 'Tarea GESTION_EVENTOS insertada.';
END
GO

IF NOT EXISTS (SELECT 1 FROM Tareas WHERE Clave = 'INSCRIPCION_EVENTOS')
BEGIN
    INSERT INTO Tareas (Clave, Nombre, Modulo) 
    VALUES ('INSCRIPCION_EVENTOS', 'Inscripción a Eventos', 'Eventos');
    PRINT 'Tarea INSCRIPCION_EVENTOS insertada.';
END
GO

-- Asignar tareas al rol Administrador por defecto (Rol 1 = Administrador)
DECLARE @IdAdmin INT = (SELECT TOP 1 Id FROM Roles WHERE Nombre = 'Administrador');

IF @IdAdmin IS NOT NULL
BEGIN
    DECLARE @IdTareaGestion INT = (SELECT Id FROM Tareas WHERE Clave = 'GESTION_EVENTOS');
    DECLARE @IdTareaInscripcion INT = (SELECT Id FROM Tareas WHERE Clave = 'INSCRIPCION_EVENTOS');

    IF NOT EXISTS (SELECT 1 FROM Tareas_Roles WHERE TareaId = @IdTareaGestion AND RolId = @IdAdmin)
    BEGIN
        INSERT INTO Tareas_Roles (TareaId, RolId) VALUES (@IdTareaGestion, @IdAdmin);
    END

    IF NOT EXISTS (SELECT 1 FROM Tareas_Roles WHERE TareaId = @IdTareaInscripcion AND RolId = @IdAdmin)
    BEGIN
        INSERT INTO Tareas_Roles (TareaId, RolId) VALUES (@IdTareaInscripcion, @IdAdmin);
    END
    PRINT 'Tareas asignadas al rol Administrador.';
END
GO
