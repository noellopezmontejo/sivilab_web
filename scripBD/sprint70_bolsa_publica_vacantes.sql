-- ==============================================================================
-- SPRINT 70: BOLSA DE TRABAJO PÚBLICA Y CARTELERA DIGITAL DE VACANTES (SIVILAB)
-- Permite a cualquier buscador de empleo consultar, filtrar y postularse
-- a las ofertas vigentes del Servicio Nacional de Empleo Chiapas.
-- ==============================================================================

USE [dbempleos];
GO

-- 1. STORED PROCEDURE: sp_Public_GetFiltrosBolsaTrabajo
-- Obtiene los catálogos y contadores para los filtros de la bolsa pública
CREATE OR ALTER PROCEDURE [dbo].[sp_Public_GetFiltrosBolsaTrabajo]
AS
BEGIN
    SET NOCOUNT ON;

    -- 1.1 Totales generales de la bolsa de empleo
    SELECT 
        COUNT(1) AS TotalVacantesActivas,
        ISNULL(SUM(ISNULL(v.NoPlazas, 1)), 0) AS TotalPlazasDisponibles,
        COUNT(DISTINCT v.CveEmpresa) AS TotalEmpresasParticipantes
    FROM Vacantes v WITH (NOLOCK)
    WHERE v.Estatus = 1;

    -- 1.2 Municipios con vacantes activas (Ordenados por cantidad de ofertas)
    SELECT 
        m.CveMunicipios AS CveMunicipio,
        m.Nombre AS MunicipioNombre,
        COUNT(v.CveVacante) AS TotalVacantes
    FROM CatMunicipios m WITH (NOLOCK)
    INNER JOIN Vacantes v WITH (NOLOCK) ON v.CveMunicipio = m.CveMunicipios
    WHERE v.Estatus = 1
    GROUP BY m.CveMunicipios, m.Nombre
    HAVING COUNT(v.CveVacante) > 0
    ORDER BY TotalVacantes DESC, m.Nombre ASC;

    -- 1.3 Escolaridades activas
    SELECT 
        esc.CveEscolaridad,
        esc.Descripcion AS EscolaridadNombre,
        COUNT(v.CveVacante) AS TotalVacantes
    FROM CatEscolaridad esc WITH (NOLOCK)
    INNER JOIN Vacantes v WITH (NOLOCK) ON v.CveEscolaridadMin = esc.CveEscolaridad
    WHERE v.Estatus = 1
    GROUP BY esc.CveEscolaridad, esc.Descripcion
    ORDER BY esc.CveEscolaridad ASC;
END
GO
PRINT '  - Stored Procedure sp_Public_GetFiltrosBolsaTrabajo creado/actualizado.';
GO

-- 2. STORED PROCEDURE: sp_Public_ListarVacantesAbiertas
-- Lista paginada y filtrada de vacantes públicas
CREATE OR ALTER PROCEDURE [dbo].[sp_Public_ListarVacantesAbiertas]
    @Busqueda NVARCHAR(100) = NULL,
    @CveMunicipio INT = NULL,
    @CveEscolaridad INT = NULL,
    @SalarioMin DECIMAL(18,2) = NULL,
    @SoloSinExperiencia BIT = 0,
    @SoloAbriendoEspacios BIT = 0,
    @Pagina INT = 1,
    @RegistrosPorPagina INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    IF @Pagina < 1 SET @Pagina = 1;
    IF @RegistrosPorPagina < 1 OR @RegistrosPorPagina > 100 SET @RegistrosPorPagina = 20;
    DECLARE @Offset INT = (@Pagina - 1) * @RegistrosPorPagina;

    SET @Busqueda = NULLIF(LTRIM(RTRIM(@Busqueda)), '');

    -- Contar el total de registros coincidentes
    DECLARE @TotalRegistros INT;

    SELECT @TotalRegistros = COUNT(1)
    FROM Vacantes v WITH (NOLOCK)
    LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa
    WHERE v.Estatus = 1
      AND (@CveMunicipio IS NULL OR @CveMunicipio = 0 OR v.CveMunicipio = @CveMunicipio)
      AND (@CveEscolaridad IS NULL OR @CveEscolaridad = 0 OR v.CveEscolaridadMin = @CveEscolaridad)
      AND (@SalarioMin IS NULL OR @SalarioMin = 0 OR ISNULL(v.Salario, 0) >= @SalarioMin)
      AND (@SoloSinExperiencia = 0 OR v.CveExperiencia = 1)
      AND (@SoloAbriendoEspacios = 0 OR (v.ObservacionDiscapacidad IS NOT NULL AND LEN(LTRIM(RTRIM(CAST(v.ObservacionDiscapacidad AS NVARCHAR(MAX))))) > 0))
      AND (@Busqueda IS NULL OR (
            v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
            OR e.Nombre LIKE '%' + @Busqueda + '%'
            OR v.Actividades LIKE '%' + @Busqueda + '%'
            OR CAST(v.CveVacante AS VARCHAR(20)) = @Busqueda
      ));

    -- Devolver página de resultados
    SELECT 
        v.CveVacante,
        v.NoVacante,
        v.PuestoOfrecido,
        ISNULL(v.Salario, 0) AS Salario,
        ISNULL(v.NoPlazas, 1) AS NoPlazas,
        v.Actividades,
        v.ResumenOferta,
        v.Vigencia,
        v.Fecha_dt AS FechaRegistro,
        v.CveMunicipio,
        ISNULL(m.Nombre, 'Chiapas') AS MunicipioNombre,
        ISNULL(e.Nombre, 'Empresa Registrada en SNE') AS EmpresaNombre,
        ISNULL(e.PSServicio, '') AS GiroEmpresa,
        ISNULL(esc.Descripcion, 'No especificada') AS EscolaridadMinima,
        ISNULL(exp.Descripcion, 'No especificada') AS ExperienciaRequerida,
        CASE WHEN v.CveExperiencia = 1 THEN 1 ELSE 0 END AS EsSinExperiencia,
        CASE WHEN v.ObservacionDiscapacidad IS NOT NULL AND LEN(LTRIM(RTRIM(CAST(v.ObservacionDiscapacidad AS NVARCHAR(MAX))))) > 0 THEN 1 ELSE 0 END AS EsAbriendoEspacios,
        (SELECT COUNT(1) FROM PostulacionesPublicas pp WHERE pp.CveVacante = v.CveVacante) AS TotalPostulaciones,
        @TotalRegistros AS TotalRegistros
    FROM Vacantes v WITH (NOLOCK)
    LEFT JOIN CatEmpresa e WITH (NOLOCK) ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN CatMunicipios m WITH (NOLOCK) ON v.CveMunicipio = m.CveMunicipios
    LEFT JOIN CatEscolaridad esc WITH (NOLOCK) ON v.CveEscolaridadMin = esc.CveEscolaridad
    LEFT JOIN CatExperiencia exp WITH (NOLOCK) ON v.CveExperiencia = exp.CveExperiencia
    WHERE v.Estatus = 1
      AND (@CveMunicipio IS NULL OR @CveMunicipio = 0 OR v.CveMunicipio = @CveMunicipio)
      AND (@CveEscolaridad IS NULL OR @CveEscolaridad = 0 OR v.CveEscolaridadMin = @CveEscolaridad)
      AND (@SalarioMin IS NULL OR @SalarioMin = 0 OR ISNULL(v.Salario, 0) >= @SalarioMin)
      AND (@SoloSinExperiencia = 0 OR v.CveExperiencia = 1)
      AND (@SoloAbriendoEspacios = 0 OR (v.ObservacionDiscapacidad IS NOT NULL AND LEN(LTRIM(RTRIM(CAST(v.ObservacionDiscapacidad AS NVARCHAR(MAX))))) > 0))
      AND (@Busqueda IS NULL OR (
            v.PuestoOfrecido LIKE '%' + @Busqueda + '%'
            OR e.Nombre LIKE '%' + @Busqueda + '%'
            OR v.Actividades LIKE '%' + @Busqueda + '%'
            OR CAST(v.CveVacante AS VARCHAR(20)) = @Busqueda
      ))
    ORDER BY v.CveVacante DESC
    OFFSET @Offset ROWS
    FETCH NEXT @RegistrosPorPagina ROWS ONLY;
END
GO
PRINT '  - Stored Procedure sp_Public_ListarVacantesAbiertas creado/actualizado.';
GO

PRINT 'Sprint 70 completado exitosamente.';
GO