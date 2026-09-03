USE [dbempleos]
GO

DELETE FROM CatEscyCarr WHERE CveCarrera >= 352;
DELETE FROM CatCarreras WHERE CveCarrera >= 352;
GO

INSERT INTO CatCarreras (Descripcion, Nivel) VALUES
('Ingenieria Agronoma', 6),
('Ingenieria Civil', 6),
('Ingenieria en Desarrollo y Tecnologias de Software', 6),
('Ingenieria en Sistemas Computacionales', 6),
('Licenciatura en Administracion de Empresas', 6),
('Licenciatura en Arquitectura y Diseno Urbano', 6),
('Licenciatura en Biologia', 6),
('Licenciatura en Biotecnologia', 6),
('Licenciatura en Ciencias de la Comunicacion', 6),
('Licenciatura en Contaduria Publica y Finanzas', 6),
('Licenciatura en Criminologia y Criminalistica', 6),
('Licenciatura en Economia', 6),
('Licenciatura en Enfermeria', 6),
('Licenciatura en Ensenanza del Ingles', 6),
('Licenciatura en Fisica', 6),
('Licenciatura en Filosofia', 6),
('Licenciatura en Gerontologia', 6),
('Licenciatura en Gestion Turistica y Hospitalidad', 6),
('Licenciatura en Lengua y Literatura Hispanicas', 6),
('Licenciatura en Medico Cirujano', 6),
('Licenciatura en Mercadotecnia Digital y Comercio Electronico', 6),
('Licenciatura en Negocios Internacionales', 6),
('Licenciatura en Nutriologia / Nutricion y Salud Alimentaria', 6),
('Licenciatura en Pedagogia y Ciencias de la Educacion', 6),
('Licenciatura en Psicologia', 6),
('Licenciatura en Sociologia', 6),
('Quimico Farmaceutico Biologo (QFB)', 6);

INSERT INTO CatEscyCarr (CveEscuela, CveCarrera)
SELECT 13, CveCarrera
FROM CatCarreras
WHERE Descripcion IN (
    'Ingenieria Agronoma',
    'Ingenieria Civil',
    'Ingenieria en Desarrollo y Tecnologias de Software',
    'Ingenieria en Sistemas Computacionales',
    'Licenciatura en Administracion de Empresas',
    'Licenciatura en Arquitectura y Diseno Urbano',
    'Licenciatura en Biologia',
    'Licenciatura en Biotecnologia',
    'Licenciatura en Ciencias de la Comunicacion',
    'Licenciatura en Contaduria Publica y Finanzas',
    'Licenciatura en Criminologia y Criminalistica',
    'Licenciatura en Economia',
    'Licenciatura en Enfermeria',
    'Licenciatura en Ensenanza del Ingles',
    'Licenciatura en Fisica',
    'Licenciatura en Filosofia',
    'Licenciatura en Gerontologia',
    'Licenciatura en Gestion Turistica y Hospitalidad',
    'Licenciatura en Lengua y Literatura Hispanicas',
    'Licenciatura en Medico Cirujano',
    'Licenciatura en Mercadotecnia Digital y Comercio Electronico',
    'Licenciatura en Negocios Internacionales',
    'Licenciatura en Nutriologia / Nutricion y Salud Alimentaria',
    'Licenciatura en Pedagogia y Ciencias de la Educacion',
    'Licenciatura en Psicologia',
    'Licenciatura en Sociologia',
    'Quimico Farmaceutico Biologo (QFB)'
)
AND NOT EXISTS (
    SELECT 1 FROM CatEscyCarr WHERE CveEscuela = 13 AND CveCarrera = CatCarreras.CveCarrera
);
GO
