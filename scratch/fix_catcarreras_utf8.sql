USE [dbempleos]
GO
UPDATE ec
SET ec.CveCarrera = canon.MinId
FROM CatEscyCarr ec
JOIN CatCarreras c ON ec.CveCarrera = c.CveCarrera
JOIN (
    SELECT Descripcion, MIN(CveCarrera) AS MinId
    FROM CatCarreras
    GROUP BY Descripcion
) canon ON c.Descripcion = canon.Descripcion
WHERE ec.CveCarrera <> canon.MinId;

DELETE FROM CatEscyCarr WHERE CveCarrera IN (
    SELECT CveCarrera FROM (
        SELECT CveCarrera, ROW_NUMBER() OVER(PARTITION BY Descripcion ORDER BY CveCarrera) AS RowNum
        FROM CatCarreras
    ) t WHERE RowNum > 1
);

DELETE FROM CatCarreras WHERE CveCarrera IN (
    SELECT CveCarrera FROM (
        SELECT CveCarrera, ROW_NUMBER() OVER(PARTITION BY Descripcion ORDER BY CveCarrera) AS RowNum
        FROM CatCarreras
    ) t WHERE RowNum > 1
);
GO
