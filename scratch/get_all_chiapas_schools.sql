USE [dbempleos]
GO
SELECT CveEscuela, Descripcion, Abreviatura 
FROM CatEscuela 
WHERE Descripcion LIKE '%Chiapas%' 
   OR Descripcion LIKE '%UNACH%' 
   OR Descripcion LIKE '%UNICACH%' 
   OR Descripcion LIKE '%Salazar%' 
   OR Descripcion LIKE '%Guardado%' 
   OR Descripcion LIKE '%Grijalva%' 
   OR Descripcion LIKE '%Maya%' 
   OR Descripcion LIKE '%Tuxtla%' 
   OR Descripcion LIKE '%Tapachula%' 
   OR Descripcion LIKE '%Comit%n%'
ORDER BY Descripcion;
GO
