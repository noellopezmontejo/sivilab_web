-- =========================================================================================
-- Sprint 53: Procedimiento para búsqueda de ofertas/vacantes para motor de Match
-- Permite buscar ofertas que no aparecen en el top match inicial, por puesto, folio o ID,
-- para que el motor de Consejería pueda evaluarlas y aplicarles las reglas de Match.
-- Si se busca directamente por folio, se incluye aun si está vencida (con indicador IsVencida).
-- En búsquedas generales, sólo se incluyen ofertas vigentes (Vigencia >= hoy y Estatus = 1).
-- =========================================================================================

IF OBJECT_ID('dbo.sp_BuscarVacantesParaMatch', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_BuscarVacantesParaMatch;
GO

CREATE PROCEDURE dbo.sp_BuscarVacantesParaMatch
    @Query NVARCHAR(150)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CleanQuery NVARCHAR(150) = LTRIM(RTRIM(ISNULL(@Query, '')));
    DECLARE @NumQuery INT = TRY_CAST(@CleanQuery AS INT);

    -- Si el query empieza con "VAC-", extraer el número
    IF @CleanQuery LIKE 'VAC-%'
    BEGIN
        SET @NumQuery = TRY_CAST(SUBSTRING(@CleanQuery, 5, 20) AS INT);
    END

    SELECT TOP 50
        v.CveVacante,
        v.NoVacante,
        v.PuestoOfrecido,
        v.CveOcupacion,
        v.Salario,
        v.NoPlazas,
        v.CveUnOpertiva,
        v.CveMunicipio,
        v.CveEscolaridadMin,
        v.CveEscolaridadMax,
        v.CveExperiencia,
        v.Habilidades,
        v.Competencias,
        v.Actividades,
        v.Estatus,
        v.CveEmpresa,
        v.Vigencia,
        CASE 
            WHEN (v.Vigencia IS NOT NULL AND CAST(v.Vigencia AS DATE) < CAST(GETDATE() AS DATE)) OR v.Estatus = 4 THEN 1 
            ELSE 0 
        END AS IsVencida,
        ISNULL(e.Nombre, 'Empresa Registrada') AS EmpresaNombre,
        ISNULL(m.Nombre, 'Tuxtla Gutiérrez') AS MunicipioNombre
    FROM Vacantes v WITH (NOLOCK)
    LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN CatMunicipios m WITH (NOLOCK) ON v.CveMunicipio = CAST(m.CveMunicipios AS INT)
    WHERE 
        (
            -- Caso 1: Búsqueda directa por folio / NoVacante -> se incluye aunque esté vencida
            (@NumQuery IS NOT NULL AND v.CveVacante = @NumQuery)
            OR (v.NoVacante = @CleanQuery)
            OR (
                -- Caso 2: Búsqueda general -> sólo vigentes (vigencia >= hoy) y activas
                (v.Estatus = 1 AND (v.Vigencia IS NULL OR CAST(v.Vigencia AS DATE) >= CAST(GETDATE() AS DATE)))
                AND (
                    @CleanQuery = ''
                    OR v.PuestoOfrecido LIKE '%' + @CleanQuery + '%'
                    OR v.NoVacante LIKE '%' + @CleanQuery + '%'
                    OR e.Nombre LIKE '%' + @CleanQuery + '%'
                )
            )
        )
    ORDER BY 
        CASE 
             WHEN @NumQuery IS NOT NULL AND v.CveVacante = @NumQuery THEN 0
             WHEN v.NoVacante = @CleanQuery THEN 1
             WHEN v.PuestoOfrecido LIKE @CleanQuery + '%' THEN 2
             ELSE 3
        END,
        v.CveVacante DESC;
END;
GO
