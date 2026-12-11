USE dbempleos;
GO

-- =======================================================================================================
-- Sprint 75: Código QR Genérico por Empresa (Consulta Pública de Ofertas Certificadas Vigentes)
-- =======================================================================================================

IF OBJECT_ID('dbo.sp_Public_GetEmpresaConOfertasCertificadas', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Public_GetEmpresaConOfertasCertificadas] AS SELECT 1');
GO

ALTER PROCEDURE [dbo].[sp_Public_GetEmpresaConOfertasCertificadas]
    @Identificador NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CveEmpresa INT = NULL;
    DECLARE @CleanId NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@Identificador, '')));

    SELECT TOP 1 @CveEmpresa = CveEmpresa
    FROM dbo.CatEmpresa
    WHERE NoEmpresa = @CleanId
       OR (TRY_CAST(@CleanId AS INT) IS NOT NULL AND CveEmpresa = TRY_CAST(@CleanId AS INT));

    IF @CveEmpresa IS NULL
    BEGIN
        RETURN;
    END

    -- 1. Datos públicos de la empresa
    SELECT
        e.CveEmpresa,
        ISNULL(e.NoEmpresa, CAST(e.CveEmpresa AS NVARCHAR(50))) AS NoEmpresa,
        ISNULL(e.Nombre, 'Empresa Registrada en SNE') AS Nombre,
        ISNULL(m.Nombre, 'Chiapas') AS MunicipioNombre
    FROM dbo.CatEmpresa e WITH (NOLOCK)
    LEFT JOIN dbo.CatMunicipios m WITH (NOLOCK) ON m.CveMunicipios = e.CveMunicipios
    WHERE e.CveEmpresa = @CveEmpresa;

    -- 2. Ofertas vigentes y certificadas (Estatus = 8 o PublicarBUE = 1)
    SELECT
        v.CveVacante,
        ISNULL(v.NoVacante, CAST(v.CveVacante AS NVARCHAR(50))) AS NoVacante,
        v.PuestoOfrecido,
        ISNULL(v.NoPlazas, 1) AS NoPlazas,
        ISNULL(v.Salario, 0) AS Salario,
        v.DiasLaboralesTipo,
        v.AclaracionesHorario,
        v.Actividades,
        v.ResumenOferta,
        v.Habilidades,
        v.Competencias,
        v.OtrasPrest,
        v.PrestacionesLey,
        v.Capacitacion,
        v.Planta,
        v.Promocion,
        v.Edad1,
        v.Edad2,
        v.Vigencia,
        v.Fecha_dt,
        ISNULL(v.Estatus, 8) AS Estatus,
        ISNULL(e.Nombre, 'Empresa Registrada en SNE') AS EmpresaNombre,
        ISNULL(e.PSServicio, '') AS GiroEmpresa,
        ISNULL(m.Nombre, 'Chiapas') AS MunicipioNombre,
        ISNULL(esc.Descripcion, 'No especificada') AS EscolaridadMinima,
        (SELECT COUNT(1) FROM dbo.PostulacionesPublicas pp WITH (NOLOCK) WHERE pp.CveVacante = v.CveVacante) AS TotalPostulacionesPublicas
    FROM dbo.Vacantes v WITH (NOLOCK)
    INNER JOIN dbo.CatEmpresa e WITH (NOLOCK) ON e.CveEmpresa = v.CveEmpresa
    LEFT JOIN dbo.CatMunicipios m WITH (NOLOCK) ON v.CveMunicipio = m.CveMunicipios
    LEFT JOIN dbo.CatEscolaridad esc WITH (NOLOCK) ON v.CveEscolaridadMin = esc.CveEscolaridad
    WHERE v.CveEmpresa = @CveEmpresa
      AND (v.Estatus = 8 OR v.PublicarBUE = 1)
      AND ISNULL(v.Estatus, 1) NOT IN (2, 3)
      AND (v.Vigencia IS NULL OR CAST(v.Vigencia AS DATE) >= CAST(GETDATE() AS DATE))
    ORDER BY v.Fecha_dt DESC, v.CveVacante DESC;
END
GO
