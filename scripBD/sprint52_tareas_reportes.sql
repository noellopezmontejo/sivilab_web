-- =======================================================
-- SPRINT 52: TAREAS PARA REPORTES Y ATENCIÓN
-- 1. sp_RegistrarTarea (para creación / actualización de tareas mediante SP)
-- 2. Inserción de Tareas:
--    - VER_REPORTES: 'Ver Panel de Reportes'
--    - REPORTE_ATENCION: 'Reporte de Citas y Atención'
-- 3. Asignación inicial a roles correspondientes mediante sp_AsignarTareaRol
-- =======================================================

IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_RegistrarTarea]') AND type in (N'P', N'PC'))
    DROP PROCEDURE [dbo].[sp_RegistrarTarea]
GO

CREATE PROCEDURE [dbo].[sp_RegistrarTarea]
    @Nombre VARCHAR(100),
    @ClaveUnica VARCHAR(50),
    @Descripcion VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = @ClaveUnica)
    BEGIN
        INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion)
        VALUES (@Nombre, @ClaveUnica, @Descripcion);
    END
    ELSE
    BEGIN
        UPDATE CatTareas
        SET Nombre = @Nombre,
            Descripcion = @Descripcion
        WHERE ClaveUnica = @ClaveUnica;
    END
END
GO

-- Registrar Tarea 1: Ver Panel de Reportes
EXEC sp_RegistrarTarea 
    @Nombre = 'Ver Panel de Reportes', 
    @ClaveUnica = 'VER_REPORTES', 
    @Descripcion = 'Permite el acceso y visualización del panel general de reportes';
GO

-- Registrar Tarea 2: Reporte de Citas y Atención
EXEC sp_RegistrarTarea 
    @Nombre = 'Reporte de Citas y Atención', 
    @ClaveUnica = 'REPORTE_ATENCION', 
    @Descripcion = 'Permite visualizar y exportar el reporte de citas y atención en el panel de reportes';
GO

-- Asignar tareas a roles clave (Rol 1: Administrador, Rol 2, 3, 4: Consejeros y coordinadores)
DECLARE @IdTareaReportes INT;
DECLARE @IdTareaAtencion INT;

SELECT @IdTareaReportes = IdTarea FROM CatTareas WHERE ClaveUnica = 'VER_REPORTES';
SELECT @IdTareaAtencion = IdTarea FROM CatTareas WHERE ClaveUnica = 'REPORTE_ATENCION';

-- Rol 1: ADMINISTRADOR
IF @IdTareaReportes IS NOT NULL EXEC sp_AsignarTareaRol @IdRol = 1, @IdTarea = @IdTareaReportes;
IF @IdTareaAtencion IS NOT NULL EXEC sp_AsignarTareaRol @IdRol = 1, @IdTarea = @IdTareaAtencion;

-- Rol 2: CONSEJERO DE EMPLEO Y CONCERTADO EMPRESARIAL
IF @IdTareaReportes IS NOT NULL EXEC sp_AsignarTareaRol @IdRol = 2, @IdTarea = @IdTareaReportes;
IF @IdTareaAtencion IS NOT NULL EXEC sp_AsignarTareaRol @IdRol = 2, @IdTarea = @IdTareaAtencion;

-- Rol 3: CONSEJERO DE EMPLEO Y PERFILAMIENTO LABORAL
IF @IdTareaReportes IS NOT NULL EXEC sp_AsignarTareaRol @IdRol = 3, @IdTarea = @IdTareaReportes;
IF @IdTareaAtencion IS NOT NULL EXEC sp_AsignarTareaRol @IdRol = 3, @IdTarea = @IdTareaAtencion;

-- Rol 4: CONSEJERO DE EMPLEO Y COORDINADOR DE OFICINA
IF @IdTareaReportes IS NOT NULL EXEC sp_AsignarTareaRol @IdRol = 4, @IdTarea = @IdTareaReportes;
IF @IdTareaAtencion IS NOT NULL EXEC sp_AsignarTareaRol @IdRol = 4, @IdTarea = @IdTareaAtencion;
GO
