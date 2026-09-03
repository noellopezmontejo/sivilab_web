USE [dbempleos]
GO
SELECT e.CveEscuela, e.Descripcion, COUNT(ec.CveCarrera) AS TotalCarrerasAsociadas
FROM CatEscuela e
LEFT JOIN CatEscyCarr ec ON e.CveEscuela = ec.CveEscuela
WHERE e.CveEscuela IN (13, 14, 639, 640, 641, 642, 643, 645, 646, 647, 648, 649)
GROUP BY e.CveEscuela, e.Descripcion
ORDER BY e.Descripcion;
GO
