-- =====================================================================
-- SPRINT 7: CATALOGO DE ESCUELAS, CARRERAS Y SUS RELACIONES (CatEscyCarr)
-- =====================================================================

USE [dbempleos]
GO

-- 1. POBLAR TABLA CatEscuela (Si no existen registros)
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatEscuela] WHERE [Abreviatura] = 'UNAM')
BEGIN
    SET IDENTITY_INSERT [dbo].[CatEscuela] ON;
    
    INSERT INTO [dbo].[CatEscuela] ([CveEscuela], [CveEscolaridad], [Descripcion], [Abreviatura]) VALUES
    (1, 6, 'Universidad Nacional Autónoma de México', 'UNAM'),
    (2, 6, 'Instituto Politécnico Nacional', 'IPN'),
    (3, 6, 'Universidad Autónoma Metropolitana', 'UAM'),
    (4, 6, 'Instituto Tecnológico y de Estudios Superiores de Monterrey', 'ITESM / Tec de Monterrey'),
    (5, 6, 'Universidad de Guadalajara', 'UDG'),
    (6, 6, 'Universidad Autónoma de Nuevo León', 'UANL'),
    (7, 6, 'Instituto Tecnológico Autónomo de México', 'ITAM'),
    (8, 6, 'Universidad Iberoamericana', 'IBERO'),
    (9, 6, 'Universidad Anáhuac', 'ANÁHUAC'),
    (10, 6, 'Universidad Autónoma del Estado de México', 'UAEMEX'),
    (11, 6, 'Benemérita Universidad Autónoma de Puebla', 'BUAP'),
    (12, 6, 'Universidad Veracruzana', 'UV'),
    (13, 6, 'Universidad Autónoma de Chiapas', 'UNACH'),
    (14, 6, 'Universidad de Ciencias y Artes de Chiapas', 'UNICACH'),
    (15, 6, 'Tecnológico Nacional de México', 'TecNM'),
    (16, 6, 'Universidad Autónoma de Baja California', 'UABC');

    SET IDENTITY_INSERT [dbo].[CatEscuela] OFF;
END
GO

-- 2. POBLAR TABLA CatCarreras
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatCarreras] WHERE [Descripcion] LIKE '%Sistemas%')
BEGIN
    SET IDENTITY_INSERT [dbo].[CatCarreras] ON;

    INSERT INTO [dbo].[CatCarreras] ([CveCarrera], [Descripcion], [Nivel]) VALUES
    (1, 'Ingeniería en Sistemas Computacionales / Computación', 6),
    (2, 'Medicina Cirujano / Médico Cirujano', 6),
    (3, 'Licenciatura en Derecho', 6),
    (4, 'Licenciatura en Administración de Empresas', 6),
    (5, 'Licenciatura en Contaduría Pública y Finanzas', 6),
    (6, 'Licenciatura en Psicología', 6),
    (7, 'Arquitectura y Diseño Urbano', 6),
    (8, 'Ingeniería Industrial y de Sistemas', 6),
    (9, 'Ingeniería Mecatrónica y Robótica', 6),
    (10, 'Ingeniería Civil', 6),
    (11, 'Licenciatura en Relaciones Internacionales', 6),
    (12, 'Licenciatura en Mercadotecnia y Comercio Internacional', 6),
    (13, 'Licenciatura en Odontología / Estomatología', 6),
    (14, 'Licenciatura en Ciencias de la Comunicación', 6),
    (15, 'Licenciatura en Gastronomía y Turismo', 6),
    (16, 'Ingeniería en Electrónica y Telecomunicaciones', 6),
    (17, 'Licenciatura en Pedagogía y Ciencias de la Educación', 6),
    (18, 'Licenciatura en Enfermería', 6),
    (19, 'Licenciatura en Diseño Gráfico y Digital', 6),
    (20, 'Químico Farmacéutico Biólogo (QFB) / Biología', 6);

    SET IDENTITY_INSERT [dbo].[CatCarreras] OFF;
END
GO

-- 3. POBLAR TABLA DE RELACION CatEscyCarr
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatEscyCarr])
BEGIN
    -- UNAM (Todas las carreras principales)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8), (1, 9), (1, 10), (1, 11), (1, 12), (1, 13), (1, 14), (1, 17), (1, 18), (1, 19), (1, 20);

    -- IPN (Enfoque en Ingenierías, Administración, Contaduría y Medicina)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (2, 1), (2, 2), (2, 4), (2, 5), (2, 8), (2, 9), (2, 10), (2, 16);

    -- UAM (Ingenierías, Ciencias Sociales, Medicina, Diseño)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (3, 1), (3, 2), (3, 3), (3, 4), (3, 6), (3, 7), (3, 8), (3, 10), (3, 14), (3, 19), (3, 20);

    -- ITESM (Sistemas, Administración, Finanzas, Industrial, Mecatrónica, Arquitectura, Comercio)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (4, 1), (4, 2), (4, 3), (4, 4), (4, 5), (4, 7), (4, 8), (4, 9), (4, 11), (4, 12), (4, 16), (4, 19);

    -- UDG
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (5, 1), (5, 2), (5, 3), (5, 4), (5, 5), (5, 6), (5, 7), (5, 8), (5, 13), (5, 15), (5, 18);

    -- UANL
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (6, 1), (6, 2), (6, 3), (6, 4), (6, 5), (6, 6), (6, 7), (6, 8), (6, 9), (6, 10), (6, 13);

    -- ITAM (Economía, Finanzas, Derecho, Sistemas, Administración)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (7, 1), (7, 3), (7, 4), (7, 5), (7, 8), (7, 11), (7, 12);

    -- IBERO (Derecho, Psicología, Comunicación, Arquitectura, Diseño, Administración)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (8, 1), (8, 3), (8, 4), (8, 6), (8, 7), (8, 11), (8, 14), (8, 19);

    -- ANÁHUAC (Medicina, Derecho, Administración, Negocios, Gastronomía, Comunicación)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (9, 1), (9, 2), (9, 3), (9, 4), (9, 5), (9, 6), (9, 11), (9, 12), (9, 14), (9, 15);

    -- UAEMEX
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (10, 1), (10, 2), (10, 3), (10, 4), (10, 5), (10, 6), (10, 7), (10, 8), (10, 10);

    -- BUAP
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (11, 1), (11, 2), (11, 3), (11, 4), (11, 5), (11, 6), (11, 7), (11, 10), (11, 13), (11, 18);

    -- UV
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (12, 1), (12, 2), (12, 3), (12, 4), (12, 5), (12, 6), (12, 14), (12, 15), (12, 18);

    -- UNACH (Chiapas)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (13, 1), (13, 2), (13, 3), (13, 4), (13, 5), (13, 6), (13, 7), (13, 8), (13, 10), (13, 17), (13, 18);

    -- UNICACH (Chiapas)
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (14, 1), (14, 6), (14, 13), (14, 15), (14, 17), (14, 19), (14, 20);

    -- TecNM
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (15, 1), (15, 4), (15, 8), (15, 9), (15, 10), (15, 16);

    -- UABC
    INSERT INTO [dbo].[CatEscyCarr] ([CveEscuela], [CveCarrera]) VALUES
    (16, 1), (16, 2), (16, 3), (16, 4), (16, 5), (16, 6), (16, 8), (16, 10), (16, 13), (16, 15);
END
GO
