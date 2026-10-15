IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='CatTareas' and xtype='U')
BEGIN
    CREATE TABLE CatTareas (
        IdTarea INT IDENTITY(1,1) PRIMARY KEY,
        Nombre VARCHAR(100) NOT NULL,
        ClaveUnica VARCHAR(50) NOT NULL UNIQUE,
        Descripcion VARCHAR(255) NULL
    )
END
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='RolTareas' and xtype='U')
BEGIN
    CREATE TABLE RolTareas (
        IdRol INT NOT NULL,
        IdTarea INT NOT NULL,
        PRIMARY KEY (IdRol, IdTarea),
        FOREIGN KEY (IdRol) REFERENCES CatRoles(IdRol) ON DELETE CASCADE,
        FOREIGN KEY (IdTarea) REFERENCES CatTareas(IdTarea) ON DELETE CASCADE
    )
END
GO

-- Insert initial tasks if none exist
IF NOT EXISTS (SELECT 1 FROM CatTareas)
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion) VALUES
    ('Ver Dashboard Administrativo', 'VER_DASHBOARD', 'Acceso a las estadísticas y gráficas principales'),
    ('Administrar Módulo de Reportes', 'CONFIG_REPORTES', 'Acceso a la configuración de logos para reportes'),
    ('Administrar Catálogos', 'ADMIN_CATALOGOS', 'Acceso a gestión de escuelas, carreras, perfiles'),
    ('Gestor de Tareas y Roles', 'GESTOR_TAREAS_ROL', 'Permite asignar y remover módulos por rol de usuario'),
    ('Seguimiento de Candidatos', 'SEGUIMIENTO_CANDIDATOS', 'Acceso a la bandeja de seguimiento a envíos y vacantes'),
    ('Administración de Empresas', 'ADMIN_EMPRESAS', 'Permite aprobar, rechazar y gestionar empresas registradas'),
    ('Administración de Ofertas', 'ADMIN_OFERTAS', 'Permite revisar vacantes y su estado de publicación'),
    ('Ver Evaluaciones de Perfilamiento', 'EVALUACIONES_VER', 'Permite visualizar el historial y resultados de pruebas psicométricas'),
    ('Asignar y Guardar Evaluaciones', 'EVALUACIONES_GUARDAR', 'Permite asignar nuevas pruebas y guardar resultados de evaluaciones'),
    ('Administración de Buscadores', 'ADMIN_BUSCADORES', 'Permite gestionar expedientes de buscadores de empleo')
END
GO

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'EVALUACIONES_VER')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion) VALUES 
    ('Ver Evaluaciones de Perfilamiento', 'EVALUACIONES_VER', 'Permite visualizar el historial y resultados de pruebas psicométricas')
END
GO

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'EVALUACIONES_GUARDAR')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion) VALUES 
    ('Asignar y Guardar Evaluaciones', 'EVALUACIONES_GUARDAR', 'Permite asignar nuevas pruebas y guardar resultados de evaluaciones')
END
GO

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'VER_REPORTES')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion) VALUES 
    ('Ver Panel de Reportes', 'VER_REPORTES', 'Permite el acceso y visualización del panel general de reportes')
END
GO

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'REPORTE_ATENCION')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion) VALUES 
    ('Reporte de Citas y Atención', 'REPORTE_ATENCION', 'Permite visualizar y exportar el reporte de citas y atención en el panel de reportes')
END
GO

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'PANEL_ATENCION')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion) VALUES 
    ('Panel de Atención', 'PANEL_ATENCION', 'Permite el acceso y operación del panel de atención ciudadana y bandeja de citas')
END
GO

IF NOT EXISTS (SELECT 1 FROM CatTareas WHERE ClaveUnica = 'ATENCION_CIUDADANA')
BEGIN
    INSERT INTO CatTareas (Nombre, ClaveUnica, Descripcion) VALUES 
    ('Módulo de Atención Ciudadana', 'ATENCION_CIUDADANA', 'Permite el acceso y operación del módulo de atención ciudadana y seguimiento a memorándums')
END
GO

-- sp_ObtenerTareas
IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_ObtenerTareas]') AND type in (N'P', N'PC'))
    DROP PROCEDURE [dbo].[sp_ObtenerTareas]
GO
CREATE PROCEDURE [dbo].[sp_ObtenerTareas]
AS
BEGIN
    SET NOCOUNT ON;
    SELECT IdTarea, Nombre, ClaveUnica, Descripcion
    FROM CatTareas
    ORDER BY Nombre ASC;
END
GO

-- sp_ObtenerTareasPorRol
IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_ObtenerTareasPorRol]') AND type in (N'P', N'PC'))
    DROP PROCEDURE [dbo].[sp_ObtenerTareasPorRol]
GO
CREATE PROCEDURE [dbo].[sp_ObtenerTareasPorRol]
    @IdRol INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT T.IdTarea, T.Nombre, T.ClaveUnica, T.Descripcion
    FROM CatTareas T
    INNER JOIN RolTareas R ON T.IdTarea = R.IdTarea
    WHERE R.IdRol = @IdRol;
END
GO

-- sp_AsignarTareaRol
IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_AsignarTareaRol]') AND type in (N'P', N'PC'))
    DROP PROCEDURE [dbo].[sp_AsignarTareaRol]
GO
CREATE PROCEDURE [dbo].[sp_AsignarTareaRol]
    @IdRol INT,
    @IdTarea INT
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM RolTareas WHERE IdRol = @IdRol AND IdTarea = @IdTarea)
    BEGIN
        INSERT INTO RolTareas (IdRol, IdTarea) VALUES (@IdRol, @IdTarea);
    END
END
GO

-- sp_RemoverTareaRol
IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_RemoverTareaRol]') AND type in (N'P', N'PC'))
    DROP PROCEDURE [dbo].[sp_RemoverTareaRol]
GO
CREATE PROCEDURE [dbo].[sp_RemoverTareaRol]
    @IdRol INT,
    @IdTarea INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM RolTareas WHERE IdRol = @IdRol AND IdTarea = @IdTarea;
END
GO
