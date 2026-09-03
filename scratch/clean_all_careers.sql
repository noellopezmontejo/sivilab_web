USE [dbempleos]
GO

UPDATE CatCarreras SET Descripcion = 'Ingenieria Agronoma' WHERE Descripcion LIKE '%Agr%noma%';
UPDATE CatCarreras SET Descripcion = 'Ingenieria Civil' WHERE Descripcion LIKE '%Civil%' AND Descripcion LIKE '%Ã%';
UPDATE CatCarreras SET Descripcion = 'Ingenieria en Desarrollo y Tecnologias de Software' WHERE Descripcion LIKE '%Desarrollo%Tecnolog%';
UPDATE CatCarreras SET Descripcion = 'Ingenieria en Sistemas Computacionales' WHERE Descripcion LIKE '%Sistemas Computacionales%' AND Descripcion LIKE '%Ã%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Administracion de Empresas' WHERE Descripcion LIKE '%Administrac%Empresas%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Arquitectura y Diseno Urbano' WHERE Descripcion LIKE '%Arquitectura%Dise%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Biologia' WHERE Descripcion LIKE '%Biolog%a%' AND Descripcion NOT LIKE '%Marina%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Biotecnologia' WHERE Descripcion LIKE '%Biotecnolog%a%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Ciencias de la Comunicacion' WHERE Descripcion LIKE '%Comunicaci%n%' AND Descripcion LIKE '%Ã%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Contaduria Publica y Finanzas' WHERE Descripcion LIKE '%Contadur%a%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Criminologia y Criminalistica' WHERE Descripcion LIKE '%Criminolog%a%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Economia' WHERE Descripcion LIKE '%Econom%a%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Enfermeria' WHERE Descripcion LIKE '%Enfermer%a%' AND Descripcion LIKE '%Ã%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Ensenanza del Ingles' WHERE Descripcion LIKE '%Ense%anza%Ingl%s%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Fisica' WHERE Descripcion LIKE '%F%sica%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Filosofia' WHERE Descripcion LIKE '%Filosof%a%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Gerontologia' WHERE Descripcion LIKE '%Gerontolog%a%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Gestion Turistica y Hospitalidad' WHERE Descripcion LIKE '%Gesti%n%Tur%stica%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Lengua y Literatura Hispanicas' WHERE Descripcion LIKE '%Hisp%nicas%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Medico Cirujano' WHERE Descripcion LIKE '%M%dico Cirujano%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Mercadotecnia Digital y Comercio Electronico' WHERE Descripcion LIKE '%Mercadotecnia%Electr%nico%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Nutriologia / Nutricion y Salud Alimentaria' WHERE Descripcion LIKE '%Nutriolog%a%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Pedagogia y Ciencias de la Educacion' WHERE Descripcion LIKE '%Pedagog%a%' AND Descripcion LIKE '%Ã%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Psicologia' WHERE Descripcion LIKE '%Psicolog%a%' AND Descripcion LIKE '%Ã%';
UPDATE CatCarreras SET Descripcion = 'Licenciatura en Sociologia' WHERE Descripcion LIKE '%Sociolog%a%';
UPDATE CatCarreras SET Descripcion = 'Quimico Farmaceutico Biologo (QFB)' WHERE Descripcion LIKE '%Qu%mico Farmac%utico%';
GO

-- Delete duplicates from CatEscyCarr first if they point to CveCarreras being removed
DELETE FROM CatEscyCarr WHERE CveCarrera IN (
    SELECT CveCarrera FROM (
        SELECT CveCarrera, ROW_NUMBER() OVER(PARTITION BY Descripcion ORDER BY CveCarrera) AS RowNum
        FROM CatCarreras
    ) t WHERE RowNum > 1
);

DELETE FROM CatCarreras WHERE CveCarrera IN (
    SELECT CveCarrera FROM (
        SELECT CveCarrera, ROW_NUMBER() OVER(PARTITION BY Descripcion ORDER BY CveCarrera) AS RowNum
        FROM CatCarreras
    ) t WHERE RowNum > 1
);
GO
