USE [dbempleos]
GO

DELETE FROM CatEscyCarr WHERE CveCarrera IN (SELECT CveCarrera FROM CatCarreras WHERE Descripcion LIKE '%Ã%');
DELETE FROM CatCarreras WHERE Descripcion LIKE '%Ã%';
GO
