USE [dbempleos]
GO
DELETE FROM CatEscyCarr WHERE CveCarrera NOT IN (SELECT CveCarrera FROM CatCarreras);
GO
