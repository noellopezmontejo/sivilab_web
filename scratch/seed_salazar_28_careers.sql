-- =====================================================================
-- REGISTRAR LAS 28 CARRERAS DE UNIVERSIDAD SALAZAR (IESCH)
-- =====================================================================

USE [dbempleos]
GO

-- 1. Asegurar la existencia de las 28 carreras en CatCarreras
DECLARE @salazar28 TABLE (
    [Nombre] VARCHAR(255)
);

INSERT INTO @salazar28 ([Nombre]) VALUES
-- Área de Salud (7)
('Licenciatura en Medico Cirujano'),
('Licenciatura en Odontologia'),
('Licenciatura en Psicologia'),
('Licenciatura en Enfermeria'),
('Quimico Farmaceutico Biologo (QFB)'),
('Licenciatura en Nutricion'),
('Licenciatura en Fisioterapia'),

-- Área de Artes e Ingeniería (7)
('Ingenieria Civil'),
('Ingenieria en Sistemas Computacionales'),
('Ingenieria en Telecomunicaciones'),
('Ingenieria Zootecnista Administrador'),
('Licenciatura en Arquitectura'),
('Licenciatura en Diseno Grafico y Comunicacion Digital'),
('Licenciatura en Gastronomia y Enologia'),

-- Área Económico-Administrativa (7)
('Licenciatura en Administracion y Gestion de Negocios'),
('Licenciatura en Administracion de Empresas'),
('Licenciatura en Administracion Turistica y Hotelera'),
('Licenciatura en Administracion de Empresas Turisticas'),
('Licenciatura en Contaduria Publica'),
('Licenciatura en Contaduria Publica y Estrategia Financiera'),
('Licenciatura en Mercadotecnia y Comercio Electronico'),

-- Área de Ciencias Sociales y Humanidades (7)
('Licenciatura en Derecho'),
('Licenciatura en Criminalistica y Criminologia'),
('Licenciatura en Ciencias de la Educacion'),
('Licenciatura en Ciencias de la Comunicacion'),
('Licenciatura en Ensenanza del Idioma Ingles'),
('Licenciatura en Educacion Fisica y Deporte'),
('Licenciatura en Trabajo Social');

-- Insertar las carreras en CatCarreras que no existan
INSERT INTO [dbo].[CatCarreras] ([Descripcion], [Nivel])
SELECT s.Nombre, 6
FROM @salazar28 s
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[CatCarreras] c WHERE LTRIM(RTRIM(c.Descripcion)) = LTRIM(RTRIM(s.Nombre))
);

-- 2. Limpiar vinculaciones previas e insertar las 28 carreras exactas para Universidad Salazar (CveEscuela = 645)
DECLARE @escuelaId INT;
SELECT TOP 1 @escuelaId = CveEscuela FROM [dbo].[CatEscuela] WHERE CveEscuela = 645 OR Descripcion LIKE '%Salazar%' OR Abreviatura LIKE '%IESCH%';

IF @escuelaId IS NOT NULL
BEGIN
    -- Limpiar vinculaciones anteriores para evitar duplicados o discrepancias
    DELETE FROM [dbo].[CatEscyCarr] WHERE CveEscuela = @escuelaId;

    -- Insertar las 28 carreras vinculadas a Universidad Salazar
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera])
    SELECT @escuelaId, c.CveCarrera
    FROM [dbo].[CatCarreras] c
    JOIN @salazar28 s ON LTRIM(RTRIM(c.Descripcion)) = LTRIM(RTRIM(s.Nombre));
END
GO
