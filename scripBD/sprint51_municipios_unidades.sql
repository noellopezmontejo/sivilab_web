-- ==============================================================================
-- sprint51_municipios_unidades.sql
-- Relación de Municipios de Chiapas con Unidades Operativas (Oficinas SNE)
-- Permite segmentar y contabilizar candidatos de Solicitante tanto por 
-- migración histórica (CatMunicipios CveMunicipios 7001..7125) como por
-- catálogo actual de dirección (c_Municipio CHP 001..125).
-- ==============================================================================
USE [dbempleos];
GO

-- 1. SP: sp_Admin_ListarMunicipiosUnidades
IF OBJECT_ID('dbo.sp_Admin_ListarMunicipiosUnidades', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Admin_ListarMunicipiosUnidades;
GO

CREATE PROCEDURE dbo.sp_Admin_ListarMunicipiosUnidades
AS
BEGIN
    SET NOCOUNT ON;

    WITH ConteoPorMun AS (
        SELECT 
            CASE 
                WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                ELSE NULL
            END AS CveMunicipioCalc,
            COUNT(*) AS TotalCandidatos
        FROM dbo.Solicitante s
        GROUP BY 
            CASE 
                WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 7001 AND 7999 THEN TRY_CAST(s.CveMunicipio AS INT)
                WHEN TRY_CAST(s.CveMunicipio AS INT) BETWEEN 1 AND 999 THEN (7000 + TRY_CAST(s.CveMunicipio AS INT))
                WHEN TRY_CAST(s.CveMunicipio2 AS INT) > 0 THEN (7000 + TRY_CAST(s.CveMunicipio2 AS INT))
                ELSE NULL
            END
    )
    SELECT 
        (7000 + TRY_CAST(c.c_Municipio AS INT)) AS CveMunicipio,
        c.c_Municipio AS CodigoPostalMun,
        c.Descripcion AS NombreMunicipio,
        ISNULL(cm.Nombre, UPPER(c.Descripcion)) AS NombreCatMunicipios,
        mu.CveUnOperativa AS CveUnOperativa,
        ISNULL(uo.Nombre, 'Sin Asignar') AS NombreUnidadOperativa,
        ISNULL(conteo.TotalCandidatos, 0) AS TotalCandidatos
    FROM dbo.c_Municipio c
    LEFT JOIN dbo.CatMunicipios cm ON (7000 + TRY_CAST(c.c_Municipio AS INT)) = TRY_CAST(cm.CveMunicipios AS INT)
    LEFT JOIN dbo.MunicipiosUnidades mu ON mu.CveMunicipio = (7000 + TRY_CAST(c.c_Municipio AS INT))
    LEFT JOIN dbo.CatUnOperativa uo ON mu.CveUnOperativa = uo.CveUnOperativa
    LEFT JOIN ConteoPorMun conteo ON conteo.CveMunicipioCalc = (7000 + TRY_CAST(c.c_Municipio AS INT))
    WHERE c.c_Estado = 'CHP'
    ORDER BY TRY_CAST(c.c_Municipio AS INT);
END
GO


-- 2. SP: sp_Admin_GuardarMunicipioUnidad
IF OBJECT_ID('dbo.sp_Admin_GuardarMunicipioUnidad', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Admin_GuardarMunicipioUnidad;
GO

CREATE PROCEDURE dbo.sp_Admin_GuardarMunicipioUnidad
    @CveMunicipio INT,
    @CveUnOperativa INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Normalizar clave al rango 7001..7999 si viene como 1..999
    IF @CveMunicipio BETWEEN 1 AND 999
        SET @CveMunicipio = 7000 + @CveMunicipio;

    -- Si se desasigna (<= 0 o NULL)
    IF @CveUnOperativa IS NULL OR @CveUnOperativa <= 0
    BEGIN
        DELETE FROM dbo.MunicipiosUnidades WHERE CveMunicipio = @CveMunicipio;
        SELECT 1 AS Success, 'Municipio desasignado correctamente' AS Message;
        RETURN;
    END

    -- Upsert
    IF EXISTS (SELECT 1 FROM dbo.MunicipiosUnidades WHERE CveMunicipio = @CveMunicipio)
    BEGIN
        UPDATE dbo.MunicipiosUnidades 
        SET CveUnOperativa = @CveUnOperativa 
        WHERE CveMunicipio = @CveMunicipio;
    END
    ELSE
    BEGIN
        INSERT INTO dbo.MunicipiosUnidades (CveMunicipio, CveUnOperativa)
        VALUES (@CveMunicipio, @CveUnOperativa);
    END

    SELECT 1 AS Success, 'Municipio asignado correctamente' AS Message;
END
GO


-- 3. SP: sp_Admin_GuardarMunicipiosUnidadesLote
IF OBJECT_ID('dbo.sp_Admin_GuardarMunicipiosUnidadesLote', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Admin_GuardarMunicipiosUnidadesLote;
GO

CREATE PROCEDURE dbo.sp_Admin_GuardarMunicipiosUnidadesLote
    @AsignacionesJson NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;

    IF @AsignacionesJson IS NULL OR ISJSON(@AsignacionesJson) = 0
    BEGIN
        RAISERROR('El formato JSON de asignaciones no es válido.', 16, 1);
        RETURN;
    END

    -- Extracción a tabla temporal (soporta tanto camelCase como PascalCase)
    SELECT 
        CASE 
            WHEN TRY_CAST(COALESCE(JSON_VALUE(item.value, '$.CveMunicipio'), JSON_VALUE(item.value, '$.cveMunicipio')) AS INT) BETWEEN 1 AND 999 
                THEN 7000 + TRY_CAST(COALESCE(JSON_VALUE(item.value, '$.CveMunicipio'), JSON_VALUE(item.value, '$.cveMunicipio')) AS INT)
            ELSE TRY_CAST(COALESCE(JSON_VALUE(item.value, '$.CveMunicipio'), JSON_VALUE(item.value, '$.cveMunicipio')) AS INT)
        END AS CveMunicipio,
        TRY_CAST(COALESCE(JSON_VALUE(item.value, '$.CveUnOperativa'), JSON_VALUE(item.value, '$.cveUnOperativa')) AS INT) AS CveUnOperativa
    INTO #TempAsignaciones
    FROM OPENJSON(@AsignacionesJson) AS item
    WHERE COALESCE(JSON_VALUE(item.value, '$.CveMunicipio'), JSON_VALUE(item.value, '$.cveMunicipio')) IS NOT NULL;

    -- Eliminar desasignados
    DELETE mu
    FROM dbo.MunicipiosUnidades mu
    JOIN #TempAsignaciones t ON mu.CveMunicipio = t.CveMunicipio
    WHERE t.CveUnOperativa IS NULL OR t.CveUnOperativa <= 0;

    -- Actualizar asignados existentes
    UPDATE mu
    SET mu.CveUnOperativa = t.CveUnOperativa
    FROM dbo.MunicipiosUnidades mu
    JOIN #TempAsignaciones t ON mu.CveMunicipio = t.CveMunicipio
    WHERE t.CveUnOperativa > 0;

    -- Insertar nuevas asignaciones
    INSERT INTO dbo.MunicipiosUnidades (CveMunicipio, CveUnOperativa)
    SELECT t.CveMunicipio, t.CveUnOperativa
    FROM #TempAsignaciones t
    WHERE t.CveUnOperativa > 0
      AND NOT EXISTS (SELECT 1 FROM dbo.MunicipiosUnidades mu WHERE mu.CveMunicipio = t.CveMunicipio);

    DECLARE @TotalProcesados INT = (SELECT COUNT(1) FROM #TempAsignaciones);
    DROP TABLE #TempAsignaciones;

    SELECT 1 AS Success, CONCAT('Se procesaron ', @TotalProcesados, ' asignaciones correctamente.') AS Message;
END
GO
