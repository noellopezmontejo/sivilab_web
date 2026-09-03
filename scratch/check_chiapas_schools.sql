USE [dbempleos]
GO
SELECT CveEscuela, Descripcion, Abreviatura 
FROM CatEscuela 
WHERE Descripcion LIKE '%CHIAPAS%' 
   OR Descripcion LIKE '%UNACH%' 
   OR Abreviatura LIKE '%UNACH%'
   OR Descripcion LIKE '%UNICACH%'
   OR Descripcion LIKE '%SALAZAR%'
   OR Descripcion LIKE '%POLITECNICA%'
   OR Descripcion LIKE '%INTERCULTURAL%'
ORDER BY Descripcion;
GO
