-- =====================================================================
-- Sprint 40 - Migración de Catálogos Estáticos a Dinámicos
-- Ejecutar con usuario DBA (el usuario 'empleos' no tiene CREATE TABLE)
-- Base de datos: dbempleos
-- =====================================================================

USE dbempleos;
GO

-- 1. CatTipoContrato - Tipos de contrato laboral
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'CatTipoContrato')
BEGIN
    CREATE TABLE CatTipoContrato (
        CveTipoContrato INT IDENTITY(1,1) PRIMARY KEY,
        Descripcion NVARCHAR(100) NOT NULL,
        Activo BIT DEFAULT 1
    );
    INSERT INTO CatTipoContrato (Descripcion) VALUES 
        ('Permanente'),
        ('Por Tiempo Determinado'),
        ('Por Obra Determinada'),
        ('Honorarios'),
        ('Otro');
    PRINT '✓ CatTipoContrato creada con 5 registros';
END
ELSE
    PRINT '→ CatTipoContrato ya existe';
GO

-- 2. CatConstanciaDocumento - Tipos de constancia/documento académico
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'CatConstanciaDocumento')
BEGIN
    CREATE TABLE CatConstanciaDocumento (
        CveConstancia INT IDENTITY(1,1) PRIMARY KEY,
        Descripcion NVARCHAR(100) NOT NULL,
        Activo BIT DEFAULT 1
    );
    INSERT INTO CatConstanciaDocumento (Descripcion) VALUES 
        ('No cuenta con constancia'),
        ('Constancia'),
        ('Certificado'),
        ('Título'),
        ('Cédula Profesional'),
        ('Carta Pasante'),
        ('Boleta de Calificaciones');
    PRINT '✓ CatConstanciaDocumento creada con 7 registros';
END
ELSE
    PRINT '→ CatConstanciaDocumento ya existe';
GO

-- 3. CatExperienciaPuesto - Experiencia laboral requerida para vacantes
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'CatExperienciaPuesto')
BEGIN
    CREATE TABLE CatExperienciaPuesto (
        CveExperienciaPuesto INT IDENTITY(1,1) PRIMARY KEY,
        Descripcion NVARCHAR(100) NOT NULL,
        Activo BIT DEFAULT 1
    );
    INSERT INTO CatExperienciaPuesto (Descripcion) VALUES 
        ('Ninguna / Prácticas'),
        ('6 meses - 1 año'),
        ('1 - 2 años'),
        ('2 - 5 años'),
        ('Más de 5 años');
    PRINT '✓ CatExperienciaPuesto creada con 5 registros';
END
ELSE
    PRINT '→ CatExperienciaPuesto ya existe';
GO

-- 4. Verificar que Chino Mandarín exista en CatIdioma (actualmente no está)
IF NOT EXISTS (SELECT 1 FROM CatIdioma WHERE Descripcion = 'Chino Mandarín')
BEGIN
    INSERT INTO CatIdioma (Descripcion) VALUES ('Chino Mandarín');
    PRINT '✓ Chino Mandarín agregado a CatIdioma';
END
GO

-- Verificación final
PRINT '';
PRINT '=== Verificación de catálogos ===';
SELECT 'CatTipoContrato' AS Tabla, COUNT(*) AS Registros FROM CatTipoContrato
UNION ALL
SELECT 'CatConstanciaDocumento', COUNT(*) FROM CatConstanciaDocumento
UNION ALL
SELECT 'CatExperienciaPuesto', COUNT(*) FROM CatExperienciaPuesto
UNION ALL
SELECT 'CatIdioma', COUNT(*) FROM CatIdioma
UNION ALL
SELECT 'CatIdiomaNivel', COUNT(*) FROM CatIdiomaNivel
UNION ALL
SELECT 'CatDiscapacidad', COUNT(*) FROM CatDiscapacidad
UNION ALL
SELECT 'CatExperiencia', COUNT(*) FROM CatExperiencia
UNION ALL
SELECT 'CatOrigenVac', COUNT(*) FROM CatOrigenVac
UNION ALL
SELECT 'nuevoCompetencias', COUNT(*) FROM nuevoCompetencias;
GO
