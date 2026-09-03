-- =====================================================================
-- SPRINT 7: REGISTRO COMPLETO DE TODAS LAS CARRERAS DE UNIVERSIDADES DE CHIAPAS
-- =====================================================================

USE [dbempleos]
GO

-- 1. INSERTAR TODAS LAS CARRERAS NECESARIAS EN CatCarreras
DECLARE @todasCarrerasChiapas TABLE (
    [Nombre] VARCHAR(255)
);

INSERT INTO @todasCarrerasChiapas ([Nombre]) VALUES
-- Salud y Biomedicina
('Licenciatura en Medico Cirujano'),
('Licenciatura en Odontologia / Cirujano Odontologo'),
('Licenciatura en Enfermeria'),
('Licenciatura en Fisioterapia'),
('Licenciatura en Gerontologia'),
('Licenciatura en Nutriologia / Nutricion'),
('Licenciatura en Medicina Veterinaria y Zootecnia'),
('Quimico Farmaceutico Biologo (QFB)'),
('Licenciatura en Salud con Enfoque Intercultural'),

-- Derecho, Ciencias Sociales y Humanidades
('Licenciatura en Derecho'),
('Licenciatura en Derecho y Juicios Orales'),
('Licenciatura en Derecho Intercultural'),
('Licenciatura en Criminologia y Criminalistica'),
('Licenciatura en Sociologia'),
('Licenciatura en Historia'),
('Licenciatura en Filosofia'),
('Licenciatura en Arqueologia'),
('Licenciatura en Pedagogia y Ciencias de la Educacion'),
('Licenciatura en Psicologia'),
('Licenciatura en Trabajo Social'),
('Licenciatura en Educacion Fisica y Deporte'),
('Licenciatura en Lengua y Literatura Hispanicas'),
('Licenciatura en Ensenanza del Ingles / Licenciatura en Ingles'),
('Licenciatura en Comunicacion Intercultural'),
('Licenciatura en Ciencias de la Comunicacion'),
('Licenciatura en Lengua y Cultura'),
('Licenciatura en Ciencias Politicas y Administracion Publica'),
('Licenciatura en Relaciones Publicas'),

-- Económico-Administrativo
('Licenciatura en Contaduria Publica'),
('Licenciatura en Contaduria Publica y Finanzas'),
('Licenciatura en Administracion de Empresas'),
('Licenciatura en Administracion y Gestion Empresarial'),
('Licenciatura en Gestion Turistica y Hospitalidad'),
('Licenciatura en Turismo Alternativo'),
('Licenciatura en Negocios Internacionales'),
('Licenciatura en Mercadotecnia y Publicidad'),
('Licenciatura en Mercadotecnia Digital y Comercio Electronico'),
('Licenciatura en Economia'),
('Licenciatura en Informatica Administrativa'),

-- Ingenierías y Tecnologías
('Ingenieria Civil'),
('Ingenieria en Desarrollo y Tecnologias de Software'),
('Ingenieria en Sistemas Computacionales'),
('Ingenieria en Nanotecnologia'),
('Ingenieria Biomedica'),
('Ingenieria Mecatronica y Robotica'),
('Ingenieria en Energias Renovables'),
('Ingenieria Agroindustrial'),
('Ingenieria Agronoma'),
('Ingenieria Industrial y de Sistemas'),
('Ingenieria Mecanica'),
('Ingenieria Electronica'),
('Ingenieria Electrica'),
('Ingenieria Electromecanica'),
('Ingenieria Bioquimica'),
('Ingenieria Quimica'),
('Ingenieria Ambiental y Sustentabilidad'),
('Ingenieria en Ciberseguridad y Ciencia de Datos'),
('Ingenieria en Inteligencia Artificial'),
('Ingenieria Ferroviaria'),
('Ingenieria en Logistica y Transporte'),
('Ingenieria Geomatica y Topografia'),
('Ingenieria en Semiconductores'),
('Ingenieria Hidraulica'),
('Ingenieria Forestal'),
('Ingenieria Agroforestal'),
('Ingenieria en Agroalimentos'),
('Ingenieria Petrolera'),
('Ingenieria en Manufactura Avanzada'),
('Ingenieria en Telecomunicaciones'),
('Ingenieria Zootecnista Administrador'),

-- Ciencias Naturales, Exactas y Artes
('Licenciatura en Biologia'),
('Licenciatura en Biologia Marina y Manejo de Cuencas'),
('Licenciatura en Ciencias de la Tierra'),
('Licenciatura en Fisica'),
('Licenciatura en Matematicas'),
('Licenciatura en Biotecnologia'),
('Licenciatura en Arquitectura'),
('Licenciatura en Artes Visuales'),
('Licenciatura en Jazz y Musica Popular'),
('Licenciatura en Musica'),
('Licenciatura en Gastronomia y Arte Culinario'),
('Licenciatura en Diseno Grafico y Digital'),
('Licenciatura en Animacion y Diseno de Contenidos Digitales');

-- Insertar carreras faltantes en CatCarreras
INSERT INTO [dbo].[CatCarreras] ([Descripcion], [Nivel])
SELECT t.Nombre, 6
FROM @todasCarrerasChiapas t
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[CatCarreras] c WHERE LTRIM(RTRIM(c.Descripcion)) = LTRIM(RTRIM(t.Nombre))
);

-- =====================================================================
-- 2. VINCULAR CARRERAS COMPLETAS A CADA UNA DE LAS 12 UNIVERSIDADES EN CatEscyCarr
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. UNACH (CveEscuela = 13)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 13;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 13, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Licenciatura en Medico Cirujano', 'Licenciatura en Enfermeria', 'Licenciatura en Gerontologia', 
    'Licenciatura en Nutriologia / Nutricion', 'Licenciatura en Medicina Veterinaria y Zootecnia', 
    'Licenciatura en Derecho', 'Licenciatura en Criminologia y Criminalistica', 'Licenciatura en Sociologia', 
    'Licenciatura en Historia', 'Licenciatura en Filosofia', 'Licenciatura en Lengua y Literatura Hispanicas', 
    'Licenciatura en Ensenanza del Ingles / Licenciatura en Ingles', 'Licenciatura en Pedagogia y Ciencias de la Educacion', 
    'Licenciatura en Contaduria Publica y Finanzas', 'Licenciatura en Administracion de Empresas', 
    'Licenciatura en Gestion Turistica y Hospitalidad', 'Licenciatura en Negocios Internacionales', 
    'Licenciatura en Mercadotecnia Digital y Comercio Electronico', 'Licenciatura en Economia', 
    'Licenciatura en Arquitectura', 'Ingenieria Civil', 'Ingenieria en Desarrollo y Tecnologias de Software', 
    'Ingenieria en Sistemas Computacionales', 'Ingenieria Agronoma', 'Ingenieria en Semiconductores', 
    'Ingenieria Hidraulica', 'Ingenieria Forestal', 'Quimico Farmaceutico Biologo (QFB)', 
    'Licenciatura en Biologia', 'Licenciatura en Fisica', 'Licenciatura en Matematicas', 
    'Licenciatura en Biotecnologia', 'Licenciatura en Ciencias de la Tierra', 'Licenciatura en Ciencias de la Comunicacion'
);

-- ---------------------------------------------------------------------
-- 2. UNICACH (CveEscuela = 14)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 14;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 14, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Licenciatura en Odontologia / Cirujano Odontologo', 'Licenciatura en Fisioterapia', 'Licenciatura en Nutriologia / Nutricion', 
    'Licenciatura en Psicologia', 'Licenciatura en Biologia', 'Licenciatura en Biologia Marina y Manejo de Cuencas', 
    'Licenciatura en Ciencias de la Tierra', 'Licenciatura en Arqueologia', 'Licenciatura en Historia', 
    'Licenciatura en Artes Visuales', 'Licenciatura en Jazz y Musica Popular', 'Licenciatura en Musica', 
    'Licenciatura en Gastronomia y Arte Culinario', 'Licenciatura en Ciencias Politicas y Administracion Publica', 
    'Ingenieria en Energias Renovables', 'Ingenieria Agroforestal', 'Ingenieria en Agroalimentos', 
    'Ingenieria Ambiental y Sustentabilidad', 'Ingenieria Geomatica y Topografia'
);

-- ---------------------------------------------------------------------
-- 3. UPChiapas (CveEscuela = 639)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 639;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 639, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Ingenieria Biomedica', 'Ingenieria en Nanotecnologia', 'Ingenieria Mecatronica y Robotica', 
    'Ingenieria en Energias Renovables', 'Ingenieria Ambiental y Sustentabilidad', 'Ingenieria en Manufactura Avanzada', 
    'Ingenieria Petrolera', 'Ingenieria Agroindustrial', 'Ingenieria en Desarrollo y Tecnologias de Software', 
    'Ingenieria en Logistica y Transporte', 'Licenciatura en Administracion y Gestion Empresarial'
);

-- ---------------------------------------------------------------------
-- 4. UNICH (CveEscuela = 640)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 640;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 640, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Licenciatura en Comunicacion Intercultural', 'Licenciatura en Derecho Intercultural', 
    'Licenciatura en Turismo Alternativo', 'Licenciatura en Lengua y Cultura', 
    'Licenciatura en Salud con Enfoque Intercultural', 'Licenciatura en Medico Cirujano'
);

-- ---------------------------------------------------------------------
-- 5. ITTG / TecNM (CveEscuela = 641)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 641;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 641, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Ingenieria Industrial y de Sistemas', 'Ingenieria en Sistemas Computacionales', 'Ingenieria Mecanica', 
    'Ingenieria Electronica', 'Ingenieria Electrica', 'Ingenieria Bioquimica', 'Ingenieria Quimica', 
    'Ingenieria en Ciberseguridad y Ciencia de Datos', 'Licenciatura en Administracion de Empresas'
);

-- ---------------------------------------------------------------------
-- 6. IT TAPACHULA / TecNM (CveEscuela = 642)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 642;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 642, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Ingenieria Civil', 'Ingenieria Quimica', 'Ingenieria Industrial y de Sistemas', 
    'Ingenieria Electromecanica', 'Ingenieria Electrica', 'Ingenieria en Sistemas Computacionales', 
    'Ingenieria en Inteligencia Artificial', 'Ingenieria en Ciberseguridad y Ciencia de Datos', 'Ingenieria Ferroviaria'
);

-- ---------------------------------------------------------------------
-- 7. IT COMITÁN / TecNM (CveEscuela = 643)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 643;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 643, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Ingenieria Agronoma', 'Ingenieria Industrial y de Sistemas', 'Ingenieria en Sistemas Computacionales', 
    'Ingenieria en Desarrollo y Tecnologias de Software', 'Licenciatura en Administracion de Empresas'
);

-- ---------------------------------------------------------------------
-- 8. UPGCH (CveEscuela = 646)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 646;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 646, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Licenciatura en Medico Cirujano', 'Licenciatura en Odontologia / Cirujano Odontologo', 
    'Licenciatura en Enfermeria', 'Quimico Farmaceutico Biologo (QFB)', 'Licenciatura en Nutriologia / Nutricion', 
    'Licenciatura en Psicologia', 'Licenciatura en Animacion y Diseno de Contenidos Digitales', 
    'Licenciatura en Arquitectura', 'Ingenieria Mecatronica y Robotica', 'Ingenieria en Sistemas Computacionales', 
    'Licenciatura en Administracion de Empresas', 'Licenciatura en Contaduria Publica', 
    'Licenciatura en Mercadotecnia y Publicidad', 'Licenciatura en Pedagogia y Ciencias de la Educacion', 
    'Licenciatura en Educacion Fisica y Deporte', 'Licenciatura en Ensenanza del Ingles / Licenciatura en Ingles', 
    'Licenciatura en Derecho', 'Licenciatura en Ciencias Politicas y Administracion Publica'
);

-- ---------------------------------------------------------------------
-- 9. UVG (CveEscuela = 647)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 647;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 647, c.CveCarrera
FROM [dbo].[CatEscuela] e
CROSS JOIN [dbo].[CatCarreras] c
WHERE e.CveEscuela = 647
AND c.Descripcion IN (
    'Licenciatura en Administracion de Empresas', 'Licenciatura en Contaduria Publica', 
    'Licenciatura en Mercadotecnia y Publicidad', 'Licenciatura en Derecho', 'Licenciatura en Psicologia', 
    'Licenciatura en Pedagogia y Ciencias de la Educacion', 'Licenciatura en Enfermeria', 
    'Licenciatura en Gastronomia y Arte Culinario', 'Licenciatura en Diseno Grafico y Digital', 
    'Licenciatura en Arquitectura', 'Ingenieria Industrial y de Sistemas', 'Ingenieria en Sistemas Computacionales', 'Ingenieria Civil'
);

-- ---------------------------------------------------------------------
-- 10. UNIVERSIDAD MAYA (CveEscuela = 648)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 648;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 648, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Licenciatura en Administracion de Empresas', 'Licenciatura en Contaduria Publica', 
    'Licenciatura en Mercadotecnia y Publicidad', 'Licenciatura en Relaciones Publicas', 
    'Licenciatura en Informatica Administrativa', 'Licenciatura en Derecho', 
    'Licenciatura en Trabajo Social', 'Licenciatura en Pedagogia y Ciencias de la Educacion', 
    'Licenciatura en Psicologia', 'Licenciatura en Enfermeria', 'Ingenieria Mecatronica y Robotica', 
    'Ingenieria en Sistemas Computacionales'
);

-- ---------------------------------------------------------------------
-- 11. FLDCH (CveEscuela = 649)
-- ---------------------------------------------------------------------
DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = 649;
INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
SELECT 649, c.CveCarrera
FROM [dbo].[CatCarreras] c
WHERE c.Descripcion IN (
    'Licenciatura en Derecho', 'Licenciatura en Derecho y Juicios Orales', 'Licenciatura en Criminologia y Criminalistica'
);
GO
