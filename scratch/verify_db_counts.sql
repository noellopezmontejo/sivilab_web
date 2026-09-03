USE [dbempleos]
GO
SELECT 
    (SELECT COUNT(*) FROM CatEscuela) AS TotalEscuelas,
    (SELECT COUNT(*) FROM CatCarreras) AS TotalCarreras,
    (SELECT COUNT(*) FROM CatEscyCarr) AS TotalRelaciones;

SELECT e.CveEscuela, e.Descripcion, COUNT(ec.CveCarrera) AS TotalCarrerasAsociadas
FROM CatEscuela e
LEFT JOIN CatEscyCarr ec ON e.CveEscuela = ec.CveEscuela
WHERE e.CveEscuela IN (13, 14, 639, 640, 645, 649)
   OR e.Abreviatura IN ('UNACH', 'UNICACH', 'UPChiapas', 'UNICH', 'IESCH / Universidad Salazar', 'FLDCH', 'ITTG / TecNM')
GROUP BY e.CveEscuela, e.Descripcion
ORDER BY e.Descripcion;
GO
