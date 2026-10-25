-- =========================================================================================
-- Sprint 60: Procedimiento Almacenado para Obtener Candidatos Compatibles (Match Engine)
-- Regla de Negocio:
--   1. Candidatos reales con solicitud activa del año en curso (YEAR = YEAR(GETDATE())).
--   2. Solicitud activa (Estatus = 1).
--   3. CURP válida registrada.
--   4. Excluir candidatos previamente vinculados o postulados a la vacante (EnvioSeguimientos).
--   5. Incluir catálogos de Escolaridad, Ocupación y Municipio reales.
--   6. Priorizar candidatos con afinidad en puesto solicitado, ocupación, municipio y fecha reciente.
-- =========================================================================================

IF OBJECT_ID('dbo.sp_Vacantes_ObtenerCandidatosCompatibles', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Vacantes_ObtenerCandidatosCompatibles;
GO

CREATE PROCEDURE dbo.sp_Vacantes_ObtenerCandidatosCompatibles
    @CveVacante INT,
    @Top INT = 50
AS
BEGIN
    SET NOCOUNT ON;

    IF @Top IS NULL OR @Top <= 0 OR @Top > 200
        SET @Top = 50;

    -- 1. Obtener datos de la vacante de referencia
    DECLARE @PuestoOfrecido NVARCHAR(250) = '';
    DECLARE @CveOcupacionVac NUMERIC(18,2) = NULL;
    DECLARE @CveMunicipioVac INT = NULL;
    DECLARE @CveEscolaridadMin INT = NULL;
    DECLARE @HabilidadesVac NVARCHAR(MAX) = '';

    SELECT 
        @PuestoOfrecido = ISNULL(PuestoOfrecido, ''),
        @CveOcupacionVac = CveOcupacion,
        @CveMunicipioVac = TRY_CAST(CveMunicipio AS INT),
        @CveEscolaridadMin = TRY_CAST(CveEscolaridadMin AS INT),
        @HabilidadesVac = ISNULL(Habilidades, '')
    FROM dbo.Vacantes WITH (NOLOCK)
    WHERE CveVacante = @CveVacante;

    -- Tokenizar las palabras principales del puesto ofrecido (longitud > 3 para evitar stop words)
    DECLARE @Words TABLE (Word NVARCHAR(50));
    DECLARE @Pos INT = 1;
    DECLARE @NextPos INT;
    DECLARE @Token NVARCHAR(50);
    DECLARE @CleanPuesto NVARCHAR(250) = REPLACE(REPLACE(REPLACE(REPLACE(@PuestoOfrecido, ',', ' '), '.', ' '), '-', ' '), '/', ' ');

    WHILE @Pos <= LEN(@CleanPuesto)
    BEGIN
        SET @NextPos = CHARINDEX(' ', @CleanPuesto, @Pos);
        IF @NextPos = 0
            SET @NextPos = LEN(@CleanPuesto) + 1;

        SET @Token = LTRIM(RTRIM(SUBSTRING(@CleanPuesto, @Pos, @NextPos - @Pos)));
        IF LEN(@Token) > 3 
           AND LOWER(@Token) NOT IN ('para', 'zona', 'tipo', 'general', 'área', 'area', 'comodín', 'comodin', 'medio', 'tiempo')
        BEGIN
            INSERT INTO @Words (Word) VALUES (@Token);
        END

        SET @Pos = @NextPos + 1;
    END

    -- 2. Filtrar solicitudes activas del año en curso
    ;WITH SolicitudesRecientes AS (
        SELECT 
            sol.CveSolicitud,
            sol.CveSolicitante,
            sol.PuestoSol,
            sol.ConocimientoyHabilidades,
            sol.Salario,
            sol.CveOcupacion,
            sol.CveExperiencia,
            ISNULL(sol.FechaSolicitud, sol.FechaRegistro) AS FechaSolicitud,
            ROW_NUMBER() OVER (
                PARTITION BY sol.CveSolicitante 
                ORDER BY ISNULL(sol.FechaSolicitud, sol.FechaRegistro) DESC, sol.CveSolicitud DESC
            ) AS rn
        FROM dbo.Solicitudes sol WITH (NOLOCK)
        WHERE sol.Estatus = 1 
          AND (sol.FechaSolicitud >= CAST(CAST(YEAR(GETDATE()) AS VARCHAR(4)) + '-01-01' AS DATE) 
               OR sol.FechaRegistro >= CAST(CAST(YEAR(GETDATE()) AS VARCHAR(4)) + '-01-01' AS DATE))
    ),
    CandidatosElegibles AS (
        SELECT 
            s.CveSolicitante AS SeekerId,
            ISNULL(s.Nombre, '') AS Nombre,
            ISNULL(s.Paterno, '') AS Paterno,
            ISNULL(s.Materno, '') AS Materno,
            ISNULL(s.Curp, '') AS Curp,
            ISNULL(s.Telefono, '') AS Telefono,
            ISNULL(s.Email, '') AS Email,
            ISNULL(s.Habilidades, '') AS Habilidades,
            s.CveEscolaridad,
            esc.Descripcion AS EscolaridadDesc,
            ISNULL(sr.CveOcupacion, s.CveOcupacion) AS CveOcupacion,
            ISNULL(ocup.Descripcion, ISNULL(sr.PuestoSol, 'No especificada')) AS OcupacionDesc,
            s.CveMunicipio,
            ISNULL(mun.Nombre, 'Tuxtla Gutiérrez') AS MunicipioNombre,
            sr.CveSolicitud,
            ISNULL(sr.PuestoSol, '') AS PuestoSol,
            ISNULL(sr.ConocimientoyHabilidades, '') AS ConocimientoyHabilidades,
            sr.Salario,
            sr.FechaSolicitud,
            sr.CveExperiencia,
            -- Cálculo de relevancia para priorizar los mejores candidatos para el Match Engine
            (
                -- Coincidencia en título de puesto solicitado
                CASE 
                    WHEN @PuestoOfrecido <> '' AND sr.PuestoSol LIKE '%' + @PuestoOfrecido + '%' THEN 40
                    WHEN EXISTS (SELECT 1 FROM @Words w WHERE sr.PuestoSol LIKE '%' + w.Word + '%') THEN 25
                    WHEN EXISTS (SELECT 1 FROM @Words w WHERE s.Habilidades LIKE '%' + w.Word + '%' OR sr.ConocimientoyHabilidades LIKE '%' + w.Word + '%') THEN 15
                    ELSE 0 
                END
                +
                -- Coincidencia en ocupación
                CASE 
                    WHEN @CveOcupacionVac IS NOT NULL AND sr.CveOcupacion = @CveOcupacionVac THEN 20
                    ELSE 0 
                END
                +
                -- Coincidencia en municipio
                CASE 
                    WHEN @CveMunicipioVac IS NOT NULL AND TRY_CAST(s.CveMunicipio AS INT) = @CveMunicipioVac THEN 10
                    ELSE 0 
                END
                +
                -- Cumplimiento de escolaridad
                CASE 
                    WHEN @CveEscolaridadMin IS NOT NULL AND TRY_CAST(s.CveEscolaridad AS INT) >= @CveEscolaridadMin THEN 10
                    ELSE 5 
                END
            ) AS RelevanciaPuntos
        FROM SolicitudesRecientes sr
        INNER JOIN dbo.Solicitante s WITH (NOLOCK) ON s.CveSolicitante = sr.CveSolicitante
        LEFT JOIN dbo.CatEscolaridad esc WITH (NOLOCK) ON TRY_CAST(s.CveEscolaridad AS INT) = esc.CveEscolaridad
        LEFT JOIN dbo.CatOcupacion ocup WITH (NOLOCK) ON TRY_CAST(ISNULL(sr.CveOcupacion, s.CveOcupacion) AS NUMERIC(18,2)) = ocup.CveOcupacion
        LEFT JOIN dbo.CatMunicipios mun WITH (NOLOCK) ON TRY_CAST(s.CveMunicipio AS INT) = TRY_CAST(mun.CveMunicipios AS INT)
        WHERE sr.rn = 1
          AND s.Curp IS NOT NULL 
          AND LEN(RTRIM(LTRIM(s.Curp))) >= 10
          -- Excluir candidatos ya postulados/vinculados a esta vacante
          AND NOT EXISTS (
              SELECT 1 
              FROM dbo.EnvioSeguimiento es WITH (NOLOCK)
              WHERE es.CveVacante = @CveVacante 
                AND es.CveSolicitante = s.CveSolicitante
          )
    )
    SELECT TOP (@Top)
        SeekerId,
        Nombre,
        Paterno,
        Materno,
        Curp,
        Telefono,
        Email,
        Habilidades,
        CveEscolaridad,
        EscolaridadDesc,
        CveOcupacion,
        OcupacionDesc,
        CveMunicipio,
        MunicipioNombre,
        CveSolicitud,
        PuestoSol,
        ConocimientoyHabilidades,
        Salario,
        FechaSolicitud,
        CveExperiencia,
        RelevanciaPuntos
    FROM CandidatosElegibles
    ORDER BY 
        RelevanciaPuntos DESC,
        FechaSolicitud DESC,
        SeekerId DESC;
END;
GO
