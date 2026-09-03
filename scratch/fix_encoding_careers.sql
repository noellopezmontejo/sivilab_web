USE [dbempleos]
GO

-- Clean up any duplicate accented entries with UTF-8 byte sequences in CatCarreras
UPDATE CatCarreras SET Descripcion = N'Ingeniería Agrónoma' WHERE Descripcion LIKE '%Agr%noma%';
UPDATE CatCarreras SET Descripcion = N'Ingeniería Civil' WHERE Descripcion LIKE '%Civil%';
UPDATE CatCarreras SET Descripcion = N'Ingeniería en Desarrollo y Tecnologías de Software' WHERE Descripcion LIKE '%Desarrollo%Tecnolog%';
UPDATE CatCarreras SET Descripcion = N'Ingeniería en Sistemas Computacionales' WHERE Descripcion LIKE '%Sistemas Computacionales%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Administración de Empresas' WHERE Descripcion LIKE '%Administrac%Empresas%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Arquitectura y Diseño Urbano' WHERE Descripcion LIKE '%Arquitectura%Dise%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Biología' WHERE Descripcion LIKE '%Biolog%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Biotecnología' WHERE Descripcion LIKE '%Biotecnolog%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Ciencias de la Comunicación' WHERE Descripcion LIKE '%Comunicaci%n%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Contaduría Pública y Finanzas' WHERE Descripcion LIKE '%Contadur%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Criminología y Criminalística' WHERE Descripcion LIKE '%Criminolog%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Economía' WHERE Descripcion LIKE '%Econom%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Enfermería' WHERE Descripcion LIKE '%Enfermer%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Enseñanza del Inglés' WHERE Descripcion LIKE '%Ense%anza%Ingl%s%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Física' WHERE Descripcion LIKE '%F%sica%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Filosofía' WHERE Descripcion LIKE '%Filosof%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Gerontología' WHERE Descripcion LIKE '%Gerontolog%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Gestión Turística y Hospitalidad' WHERE Descripcion LIKE '%Gesti%n%Tur%stica%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Lengua y Literatura Hispánicas' WHERE Descripcion LIKE '%Hisp%nicas%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Médico Cirujano' WHERE Descripcion LIKE '%M%dico Cirujano%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Mercadotecnia Digital y Comercio Electrónico' WHERE Descripcion LIKE '%Mercadotecnia%Electr%nico%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Nutriología / Nutrición y Salud Alimentaria' WHERE Descripcion LIKE '%Nutriolog%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Pedagogía y Ciencias de la Educación' WHERE Descripcion LIKE '%Pedagog%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Psicología' WHERE Descripcion LIKE '%Psicolog%a%';
UPDATE CatCarreras SET Descripcion = N'Licenciatura en Sociología' WHERE Descripcion LIKE '%Sociolog%a%';
UPDATE CatCarreras SET Descripcion = N'Químico Farmacéutico Biólogo (QFB)' WHERE Descripcion LIKE '%Qu%mico Farmac%utico%';
GO

-- Delete duplicate carrier entries that have identical normalized names
WITH CTE AS (
    SELECT CveCarrera, Descripcion,
           ROW_NUMBER() OVER(PARTITION BY Descripcion ORDER BY CveCarrera) AS RowNum
    FROM CatCarreras
)
DELETE FROM CTE WHERE RowNum > 1;
GO
