-- Script de actualización del catálogo CatEscolaridad
-- Sistema SIVILAB - Servicio Nacional de Empleo Chiapas

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CatEscolaridad')
BEGIN
    CREATE TABLE [dbo].[CatEscolaridad](
        [CveEscolaridad] SMALLINT NOT NULL PRIMARY KEY,
        [Descripcion] NVARCHAR(150) NOT NULL
    );
END
GO

MERGE INTO CatEscolaridad AS target
USING (VALUES 
    (1, N'Sabe Leer y Escribir'),
    (2, N'Primaria'),
    (3, N'Secundaria'),
    (4, N'Preparatoria / Bachillerato'),
    (5, N'Carrera Técnica'),
    (6, N'Licenciatura / Profesional'),
    (7, N'Maestría'),
    (8, N'Doctorado')
) AS source (CveEscolaridad, Descripcion)
ON target.CveEscolaridad = source.CveEscolaridad
WHEN MATCHED THEN 
    UPDATE SET Descripcion = source.Descripcion
WHEN NOT MATCHED THEN
    INSERT (CveEscolaridad, Descripcion)
    VALUES (source.CveEscolaridad, source.Descripcion);
GO

SELECT * FROM CatEscolaridad ORDER BY CveEscolaridad;
GO
