-- =========================================================================================
-- Sprint 53: Procedimiento para búsqueda de ofertas/vacantes para motor de Match
-- Permite buscar ofertas que no aparecen en el top match inicial, por puesto, folio o ID,
-- para que el motor de Consejería pueda evaluarlas y aplicarles las reglas de Match.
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
        ISNULL(e.Nombre, 'Empresa Registrada') AS EmpresaNombre,
        ISNULL(m.Nombre, 'Tuxtla Gutiérrez') AS MunicipioNombre
    FROM Vacantes v WITH (NOLOCK)
    LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN CatMunicipios m WITH (NOLOCK) ON v.CveMunicipio = CAST(m.CveMunicipios AS INT)
    WHERE v.Estatus = 1
      AND (
          @CleanQuery = ''
          OR v.PuestoOfrecido LIKE '%' + @CleanQuery + '%'
          OR v.NoVacante LIKE '%' + @CleanQuery + '%'
          OR (@NumQuery IS NOT NULL AND v.CveVacante = @NumQuery)
          OR e.Nombre LIKE '%' + @CleanQuery + '%'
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
