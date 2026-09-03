USE [dbempleos]
GO
SELECT c.CveCarrera, c.Descripcion 
FROM CatEscyCarr ec
JOIN CatCarreras c ON ec.CveCarrera = c.CveCarrera
WHERE ec.CveEscuela = 13
ORDER BY c.Descripcion;
GO
