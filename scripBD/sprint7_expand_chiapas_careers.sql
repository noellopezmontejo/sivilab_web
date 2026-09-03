-- =====================================================================
-- SPRINT 7: EXPANSION COMPLETA Y ABUNDANTE DE CARRERAS DE UNIVERSIDADES DE CHIAPAS
-- =====================================================================

USE [dbempleos]
GO

-- 1. INSERTAR TODAS LAS CARRERAS REALES DE CHIAPAS EN CatCarreras
DECLARE @carrerasExt TABLE (
    [Nombre] VARCHAR(255)
);

INSERT INTO @carrerasExt ([Nombre]) VALUES
-- Salud y Ciencias Médicas
('Licenciatura en Médico Cirujano'),
('Licenciatura en Cirujano Dentista / Odontología'),
('Licenciatura en Enfermería'),
('Licenciatura en Fisioterapia'),
('Licenciatura en Gerontología'),
('Licenciatura en Nutriología / Nutrición y Salud Alimentaria'),
('Licenciatura en Medicina Veterinaria y Zootecnia'),
('Químico Farmacéutico Biólogo (QFB)'),
('Licenciatura en Salud con Enfoque Intercultural'),

-- Derecho, Ciencias Sociales y Humanidades
('Licenciatura en Derecho'),
('Licenciatura en Derecho y Juicios Orales'),
('Licenciatura en Derecho Intercultural'),
('Licenciatura en Criminología y Criminalística'),
('Licenciatura en Sociología'),
('Licenciatura en Historia'),
('Licenciatura en Filosofía'),
('Licenciatura en Arqueología'),
('Licenciatura en Pedagogía y Ciencias de la Educación'),
('Licenciatura en Psicología'),
('Licenciatura en Trabajo Social'),
('Licenciatura en Educación Física y Deporte'),
('Licenciatura en Lengua y Literatura Hispánicas'),
('Licenciatura en Enseñanza del Inglés'),
('Licenciatura en Comunicación Intercultural'),
('Licenciatura en Ciencias de la Comunicación'),
('Licenciatura en Lengua y Cultura'),

-- Negocios, Administración y Economía
('Licenciatura en Contaduría Pública y Finanzas'),
('Licenciatura en Administración de Empresas'),
('Licenciatura en Gestión Turística y Hospitalidad'),
('Licenciatura en Turismo Alternativo'),
('Licenciatura en Negocios Internacionales'),
('Licenciatura en Mercadotecnia Digital y Comercio Electrónico'),
('Licenciatura en Economía'),
('Licenciatura en Gestión Institucional y Políticas Públicas'),
('Licenciatura en Administración y Gestión Empresarial'),

-- Ingenierías y Tecnologías
('Ingeniería Civil'),
('Ingeniería en Desarrollo y Tecnologías de Software'),
('Ingeniería en Sistemas Computacionales'),
('Ingeniería en Nanotecnología'),
('Ingeniería Biomédica'),
('Ingeniería Mecatrónica y Robótica'),
('Ingeniería en Energías Renovables'),
('Ingeniería Agroindustrial'),
('Ingeniería Agrónoma'),
('Ingeniería Industrial y de Sistemas'),
('Ingeniería Mecánica'),
('Ingeniería Electrónica'),
('Ingeniería Eléctrica'),
('Ingeniería Bioquímica'),
('Ingeniería en Ciberseguridad y Ciencia de Datos'),
('Ingeniería en Logística y Transporte'),
('Ingeniería en Geomática y Topografía'),

-- Ciencias Naturales, Exactas y Artes
('Licenciatura en Biología'),
('Licenciatura en Biología Marina y Manejo de Cuencas'),
('Licenciatura en Ciencias de la Tierra'),
('Licenciatura en Física'),
('Licenciatura en Matemáticas'),
('Licenciatura en Biotecnología'),
('Licenciatura en Arquitectura y Diseño Urbano'),
('Licenciatura en Artes Visuales'),
('Licenciatura en Jazz y Música Popular'),
('Licenciatura en Música'),
('Licenciatura en Gastronomía y Arte Culinario'),
('Licenciatura en Diseño Gráfico Digital');

-- Insertar carreras faltantes en CatCarreras
INSERT INTO [dbo].[CatCarreras] ([Descripcion], [Nivel])
SELECT c.Nombre, 6
FROM @carrerasExt c
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[CatCarreras] cc 
    WHERE LTRIM(RTRIM(cc.Descripcion)) = LTRIM(RTRIM(c.Nombre))
);

-- =====================================================================
-- 2. VINCULAR CARRERAS COMPLETAS A CADA UNIVERSIDAD EN CatEscyCarr
-- =====================================================================

-- ---------------------------------------------------------------------
-- A. UNACH (Universidad Autónoma de Chiapas - CveEscuela = 13 o por nombre)
-- ---------------------------------------------------------------------
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE (e.CveEscuela = 13 OR e.Abreviatura = 'UNACH' OR e.Descripcion LIKE '%Autónoma de Chiapas%')
AND c.Descripcion IN (
    'Licenciatura en Médico Cirujano',
    'Licenciatura en Gerontología',
    'Licenciatura en Nutriología / Nutrición y Salud Alimentaria',
    'Licenciatura en Medicina Veterinaria y Zootecnia',
    'Licenciatura en Enfermería',
    'Licenciatura en Derecho',
    'Licenciatura en Criminología y Criminalística',
    'Licenciatura en Sociología',
    'Licenciatura en Historia',
    'Licenciatura en Filosofía',
    'Licenciatura en Lengua y Literatura Hispánicas',
    'Licenciatura en Enseñanza del Inglés',
    'Licenciatura en Pedagogía y Ciencias de la Educación',
    'Licenciatura en Contaduría Pública y Finanzas',
    'Licenciatura en Administración de Empresas',
    'Licenciatura en Gestión Turística y Hospitalidad',
    'Licenciatura en Negocios Internacionales',
    'Licenciatura en Mercadotecnia Digital y Comercio Electrónico',
    'Licenciatura en Arquitectura y Diseño Urbano',
    'Ingeniería Civil',
    'Ingeniería en Desarrollo y Tecnologías de Software',
    'Ingeniería en Sistemas Computacionales',
    'Ingeniería Agrónoma',
    'Químico Farmacéutico Biólogo (QFB)',
    'Licenciatura en Biología',
    'Licenciatura en Física',
    'Licenciatura en Matemáticas',
    'Licenciatura en Biotecnología',
    'Licenciatura en Ciencias de la Tierra',
    'Licenciatura en Psicología',
    'Licenciatura en Ciencias de la Comunicación',
    'Licenciatura en Economía'
)
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- ---------------------------------------------------------------------
-- B. UNICACH (Universidad de Ciencias y Artes de Chiapas - CveEscuela = 14)
-- ---------------------------------------------------------------------
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE (e.CveEscuela = 14 OR e.Abreviatura = 'UNICACH' OR e.Descripcion LIKE '%Ciencias y Artes de Chiapas%')
AND c.Descripcion IN (
    'Licenciatura en Cirujano Dentista / Odontología',
    'Licenciatura en Fisioterapia',
    'Licenciatura en Nutriología / Nutrición y Salud Alimentaria',
    'Licenciatura en Psicología',
    'Licenciatura en Biología',
    'Licenciatura en Biología Marina y Manejo de Cuencas',
    'Licenciatura en Ciencias de la Tierra',
    'Licenciatura en Arqueología',
    'Licenciatura en Historia',
    'Licenciatura en Artes Visuales',
    'Licenciatura en Jazz y Música Popular',
    'Licenciatura en Música',
    'Licenciatura en Gastronomía y Arte Culinario',
    'Licenciatura en Mercadotecnia Digital y Comercio Electrónico',
    'Licenciatura en Gestión Institucional y Políticas Públicas',
    'Ingeniería en Energías Renovables',
    'Ingeniería Agroindustrial',
    'Ingeniería en Geomática y Topografía',
    'Ingeniería en Desarrollo y Tecnologías de Software'
)
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- ---------------------------------------------------------------------
-- C. UPChiapas (Universidad Politécnica de Chiapas - CveEscuela = 639)
-- ---------------------------------------------------------------------
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE (e.CveEscuela = 639 OR e.Abreviatura = 'UPChiapas' OR e.Descripcion LIKE '%Politécnica de Chiapas%')
AND c.Descripcion IN (
    'Ingeniería Biomédica',
    'Ingeniería en Nanotecnología',
    'Ingeniería Mecatrónica y Robótica',
    'Ingeniería en Energías Renovables',
    'Ingeniería Agroindustrial',
    'Ingeniería en Desarrollo y Tecnologías de Software',
    'Ingeniería en Logística y Transporte',
    'Licenciatura en Administración y Gestión Empresarial'
)
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- ---------------------------------------------------------------------
-- D. UNICH (Universidad Intercultural de Chiapas - CveEscuela = 640)
-- ---------------------------------------------------------------------
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE (e.CveEscuela = 640 OR e.Abreviatura = 'UNICH' OR e.Descripcion LIKE '%Intercultural de Chiapas%')
AND c.Descripcion IN (
    'Licenciatura en Comunicación Intercultural',
    'Licenciatura en Derecho Intercultural',
    'Licenciatura en Turismo Alternativo',
    'Licenciatura en Lengua y Cultura',
    'Licenciatura en Salud con Enfoque Intercultural'
)
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- ---------------------------------------------------------------------
-- E. ITTG / TecNM (Instituto Tecnológico de Tuxtla Gutiérrez)
-- ---------------------------------------------------------------------
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE (e.Abreviatura LIKE '%ITTG%' OR e.Descripcion LIKE '%Tuxtla Gutiérrez%')
AND c.Descripcion IN (
    'Ingeniería Industrial y de Sistemas',
    'Ingeniería en Sistemas Computacionales',
    'Ingeniería Mecánica',
    'Ingeniería Electrónica',
    'Ingeniería Eléctrica',
    'Ingeniería Bioquímica',
    'Ingeniería en Ciberseguridad y Ciencia de Datos',
    'Licenciatura en Administración de Empresas'
)
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- ---------------------------------------------------------------------
-- F. IESCH / Universidad Salazar (CveEscuela = 645)
-- ---------------------------------------------------------------------
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE (e.CveEscuela = 645 OR e.Abreviatura LIKE '%IESCH%' OR e.Descripcion LIKE '%Estudios Superiores de Chiapas%')
AND c.Descripcion IN (
    'Licenciatura en Médico Cirujano',
    'Licenciatura en Cirujano Dentista / Odontología',
    'Licenciatura en Enfermería',
    'Licenciatura en Fisioterapia',
    'Licenciatura en Nutriología / Nutrición y Salud Alimentaria',
    'Licenciatura en Criminología y Criminalística',
    'Licenciatura en Derecho',
    'Licenciatura en Contaduría Pública y Finanzas',
    'Licenciatura en Administración de Empresas',
    'Licenciatura en Gastronomía y Arte Culinario',
    'Licenciatura en Psicología',
    'Licenciatura en Trabajo Social',
    'Licenciatura en Pedagogía y Ciencias de la Educación',
    'Ingeniería Civil',
    'Ingeniería en Sistemas Computacionales',
    'Licenciatura en Arquitectura y Diseño Urbano'
)
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- ---------------------------------------------------------------------
-- G. FLDCH (Facultad Libre de Derecho de Chiapas - CveEscuela = 649)
-- ---------------------------------------------------------------------
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE (e.CveEscuela = 649 OR e.Abreviatura = 'FLDCH' OR e.Descripcion LIKE '%Libre de Derecho de Chiapas%')
AND c.Descripcion IN (
    'Licenciatura en Derecho',
    'Licenciatura en Derecho y Juicios Orales',
    'Licenciatura en Criminología y Criminalística'
)
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);
GO
