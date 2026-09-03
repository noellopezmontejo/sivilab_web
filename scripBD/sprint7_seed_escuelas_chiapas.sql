-- =====================================================================
-- SPRINT 7: EXPANSION DE CATALOGOS DE ESCUELAS Y CARRERAS DE CHIAPAS
-- =====================================================================

USE [dbempleos]
GO

-- 1. REGISTRAR UNIVERSIDADES PUBLICAS Y PRIVADAS DE CHIAPAS EN CatEscuela
DECLARE @chiapasEscuelas TABLE (
    [Abreviatura] VARCHAR(255),
    [Descripcion] VARCHAR(255)
);

INSERT INTO @chiapasEscuelas ([Abreviatura], [Descripcion]) VALUES
('UNACH', 'Universidad Autónoma de Chiapas'),
('UNICACH', 'Universidad de Ciencias y Artes de Chiapas'),
('UPChiapas', 'Universidad Politécnica de Chiapas'),
('UNICH', 'Universidad Intercultural de Chiapas'),
('ITTG / TecNM', 'Instituto Tecnológico de Tuxtla Gutiérrez'),
('IT TAPACHULA / TecNM', 'Instituto Tecnológico de Tapachula'),
('IT COMITÁN / TecNM', 'Instituto Tecnológico de Comitán'),
('UBBJ CHIAPAS', 'Universidades para el Bienestar Benito Juárez García'),
('IESCH / Universidad Salazar', 'Instituto de Estudios Superiores de Chiapas'),
('UPGCH', 'Universidad Pablo Guardado Chávez'),
('UVG', 'Universidad Valle del Grijalva'),
('UNIVERSIDAD MAYA', 'Universidad Maya'),
('FLDCH', 'Facultad Libre de Derecho de Chiapas'),
('UMESO', 'Universidad Mesoamericana'),
('UNIVERSIDAD SAN MARCOS', 'Universidad San Marcos');

-- Insertar las escuelas que no existan aún
INSERT INTO [dbo].[CatEscuela] ([CveEscolaridad], [Descripcion], [Abreviatura])
SELECT 6, e.Descripcion, e.Abreviatura
FROM @chiapasEscuelas e
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscuela] c 
    WHERE c.Abreviatura = e.Abreviatura OR c.Descripcion = e.Descripcion
);

-- 2. REGISTRAR CARRERAS ESPECIALIZADAS DE CHIAPAS EN CatCarreras
DECLARE @chiapasCarreras TABLE (
    [Descripcion] VARCHAR(255)
);

INSERT INTO @chiapasCarreras ([Descripcion]) VALUES
('Ingeniería en Nanotecnología'),
('Ingeniería Biomédica'),
('Ingeniería en Energías Renovables'),
('Ingeniería Agroindustrial'),
('Licenciatura en Biología Marina y Manejo de Cuencas'),
('Licenciatura en Arqueología'),
('Licenciatura en Jazz y Música Popular'),
('Licenciatura en Comunicación Intercultural'),
('Licenciatura en Derecho Intercultural'),
('Licenciatura en Desarrollo Sustentable y Turismo Alternativo'),
('Licenciatura en Fisioterapia'),
('Licenciatura en Criminología y Criminalística'),
('Licenciatura en Gastronomía y Arte Culinario'),
('Licenciatura en Medicina Veterinaria y Zootecnia'),
('Ingeniería en Tecnologías de la Información y Software'),
('Ingeniería en Ciberseguridad y Datos'),
('Licenciatura en Cirujano Dentista / Odontología'),
('Licenciatura en Nutrición y Salud Alimentaria');

INSERT INTO [dbo].[CatCarreras] ([Descripcion], [Nivel])
SELECT c.Descripcion, 6
FROM @chiapasCarreras c
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[CatCarreras] cc WHERE cc.Descripcion = c.Descripcion
);

-- 3. VINCULAR UNIVERSIDADES DE CHIAPAS CON SUS CARRERAS EN CatEscyCarr
-- Vincular UNACH con todas las carreras de salud, ingenierías y ciencias sociales
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE e.Abreviatura = 'UNACH'
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- Vincular UNICACH con sus especialidades (Biología, Arqueología, Música, Fisioterapia, Energías)
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
JOIN [dbo].[CatCarreras] c ON c.Descripcion IN (
    'Licenciatura en Biología Marina y Manejo de Cuencas',
    'Licenciatura en Arqueología',
    'Licenciatura en Jazz y Música Popular',
    'Licenciatura en Fisioterapia',
    'Ingeniería en Energías Renovables',
    'Licenciatura en Gastronomía y Arte Culinario',
    'Licenciatura en Cirujano Dentista / Odontología',
    'Licenciatura en Nutrición y Salud Alimentaria'
)
WHERE e.Abreviatura = 'UNICACH'
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- Vincular UPChiapas con sus ingenierías de vanguardia
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
JOIN [dbo].[CatCarreras] c ON c.Descripcion IN (
    'Ingeniería en Nanotecnología',
    'Ingeniería Biomédica',
    'Ingeniería en Energías Renovables',
    'Ingeniería Agroindustrial',
    'Ingeniería en Tecnologías de la Información y Software'
)
WHERE e.Abreviatura = 'UPChiapas'
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- Vincular UNICH con sus carreras interculturales
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
JOIN [dbo].[CatCarreras] c ON c.Descripcion IN (
    'Licenciatura en Comunicación Intercultural',
    'Licenciatura en Derecho Intercultural',
    'Licenciatura en Desarrollo Sustentable y Turismo Alternativo'
)
WHERE e.Abreviatura = 'UNICH'
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- Vincular ITTG / TecNM con ingenierías tecnológicas
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
JOIN [dbo].[CatCarreras] c ON c.Descripcion IN (
    'Ingeniería en Tecnologías de la Información y Software',
    'Ingeniería en Ciberseguridad y Datos',
    'Ingeniería Agroindustrial',
    'Ingeniería en Energías Renovables'
)
WHERE e.Abreviatura = 'ITTG / TecNM'
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);

-- Vincular IESCH / Universidad Salazar con Medicina, Odontología, Criminología, Gastronomía
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT e.CveEscuela, c.CveCarrera
FROM [dbo].[CatEscuela] e
JOIN [dbo].[CatCarreras] c ON c.Descripcion IN (
    'Licenciatura en Cirujano Dentista / Odontología',
    'Licenciatura en Criminología y Criminalística',
    'Licenciatura en Gastronomía y Arte Culinario',
    'Licenciatura en Fisioterapia',
    'Licenciatura en Nutrición y Salud Alimentaria'
)
WHERE e.Abreviatura = 'IESCH / Universidad Salazar'
AND NOT EXISTS (
    SELECT 1 FROM [dbo].[CatEscyCarr] x WHERE x.CveEscuela = e.CveEscuela AND x.CveCarrera = c.CveCarrera
);
GO
