-- sprint61_sp_reportes_forape.sql
-- Stored Procedure para el Cuaderno de Reportes FORAPE (Dirección de Vinculación e Información Ocupacional)

IF OBJECT_ID('dbo.sp_Reportes_FORAPE', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Reportes_FORAPE;
GO

CREATE PROCEDURE dbo.sp_Reportes_FORAPE
    @Anio INT,
    @MesCorte INT = 12
AS
BEGIN
    SET NOCOUNT ON;

    IF @MesCorte < 1 SET @MesCorte = 1;
    IF @MesCorte > 12 SET @MesCorte = 12;

    -- Helper inline mapping de CveUnOperativa a las 5 oficinas principales
    -- 1: Tuxtla Gutiérrez, 2: Tapachula, 3: San Cristóbal de Las Casas, 4: Comitán de Domínguez, 5/6: Palenque

    -- =========================================================================
    -- 1. PACTO POR LA PRIMERA INFANCIA (Servicios de Vinculación Laboral)
    --    Devuelve filas por Ejercicio y Mes (1..12)
    -- =========================================================================
    SELECT
        YEAR(s.Fecha_Alta) AS Ejercicio,
        MONTH(s.Fecha_Alta) AS Mes,
        COUNT(DISTINCT pi.CveSolicitante) AS NoTrabajadores,
        COUNT(*) AS NoHijos,
        SUM(CASE WHEN pi.CveGenero = 2 THEN 1 ELSE 0 END) AS Mujeres,
        SUM(CASE WHEN pi.CveGenero = 1 THEN 1 ELSE 0 END) AS Hombres,
        SUM(CASE WHEN DATEDIFF(YEAR, pi.FechaNacimiento, ISNULL(s.Fecha_Alta, GETDATE())) <= 0 THEN 1 ELSE 0 END) AS Edad0,
        SUM(CASE WHEN DATEDIFF(YEAR, pi.FechaNacimiento, ISNULL(s.Fecha_Alta, GETDATE())) = 1 THEN 1 ELSE 0 END) AS Edad1,
        SUM(CASE WHEN DATEDIFF(YEAR, pi.FechaNacimiento, ISNULL(s.Fecha_Alta, GETDATE())) = 2 THEN 1 ELSE 0 END) AS Edad2,
        SUM(CASE WHEN DATEDIFF(YEAR, pi.FechaNacimiento, ISNULL(s.Fecha_Alta, GETDATE())) = 3 THEN 1 ELSE 0 END) AS Edad3,
        SUM(CASE WHEN DATEDIFF(YEAR, pi.FechaNacimiento, ISNULL(s.Fecha_Alta, GETDATE())) = 4 THEN 1 ELSE 0 END) AS Edad4,
        SUM(CASE WHEN DATEDIFF(YEAR, pi.FechaNacimiento, ISNULL(s.Fecha_Alta, GETDATE())) >= 5 THEN 1 ELSE 0 END) AS Edad5,
        SUM(CASE WHEN ISNULL(pi.CveEscolaridad, 1) = 1 THEN 1 ELSE 0 END) AS NEEE,
        SUM(CASE WHEN pi.CveEscolaridad = 2 THEN 1 ELSE 0 END) AS Preescolar,
        SUM(CASE WHEN pi.CveEscolaridad >= 3 THEN 1 ELSE 0 END) AS Primaria
    FROM dbo.SolicitantePrimeraInfancia pi WITH (NOLOCK)
    INNER JOIN dbo.Solicitante s WITH (NOLOCK) ON s.CveSolicitante = pi.CveSolicitante
    WHERE s.Fecha_Alta IS NOT NULL
      AND YEAR(s.Fecha_Alta) IN (@Anio - 1, @Anio)
      AND (YEAR(s.Fecha_Alta) < @Anio OR MONTH(s.Fecha_Alta) <= @MesCorte)
    GROUP BY YEAR(s.Fecha_Alta), MONTH(s.Fecha_Alta)
    ORDER BY Ejercicio, Mes;

    -- =========================================================================
    -- 2. PROGRAMA ABRIENDO ESPACIOS (Por Mes y Oficina)
    -- =========================================================================
    ;WITH AtendidosAE AS (
        SELECT
            MONTH(a.Fecha) AS Mes,
            CASE
                WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
                WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
                WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
                WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
                ELSE 'Tuxtla Gutiérrez'
            END AS Municipio,
            CASE WHEN DATEDIFF(YEAR, s.Fechanac, a.Fecha) >= 60 THEN 1 ELSE 0 END AS EsAdultoMayor,
            CASE WHEN LEN(LTRIM(RTRIM(ISNULL(CAST(s.ObservacionDiscapacidad AS NVARCHAR(MAX)), '')))) > 0
                      OR EXISTS (SELECT 1 FROM dbo.DiscapacidadSol sd WITH (NOLOCK) WHERE sd.CveSolicitante = s.CveSolicitante)
                 THEN 1 ELSE 0 END AS EsDiscapacitado,
            CASE WHEN ISNULL(s.CveSituacionMigratoria, 0) > 1 OR ISNULL(s.CveNacionalidad, 1) = 2 THEN 1 ELSE 0 END AS EsMigrante,
            s.CveSexo
        FROM dbo.AtencionSolicitante a WITH (NOLOCK)
        INNER JOIN dbo.Solicitante s WITH (NOLOCK) ON s.CveSolicitante = a.CveSolicitante
        LEFT JOIN dbo.CatUnOperativa uo WITH (NOLOCK) ON uo.CveUnOperativa = ISNULL(s.CveUnOperativa, 1)
        WHERE YEAR(a.Fecha) = @Anio AND MONTH(a.Fecha) <= @MesCorte
    ),
    ColocadosAE AS (
        SELECT
            MONTH(ISNULL(es.FechaCol, es.FechaEnvio)) AS Mes,
            CASE
                WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
                WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
                WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
                WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
                ELSE 'Tuxtla Gutiérrez'
            END AS Municipio,
            CASE WHEN DATEDIFF(YEAR, s.Fechanac, ISNULL(es.FechaCol, es.FechaEnvio)) >= 60 THEN 1 ELSE 0 END AS EsAdultoMayor,
            CASE WHEN LEN(LTRIM(RTRIM(ISNULL(CAST(s.ObservacionDiscapacidad AS NVARCHAR(MAX)), '')))) > 0
                      OR EXISTS (SELECT 1 FROM dbo.DiscapacidadSol sd WITH (NOLOCK) WHERE sd.CveSolicitante = s.CveSolicitante)
                 THEN 1 ELSE 0 END AS EsDiscapacitado,
            CASE WHEN ISNULL(s.CveSituacionMigratoria, 0) > 1 OR ISNULL(s.CveNacionalidad, 1) = 2 THEN 1 ELSE 0 END AS EsMigrante,
            s.CveSexo
        FROM dbo.EnvioSeguimiento es WITH (NOLOCK)
        INNER JOIN dbo.Solicitante s WITH (NOLOCK) ON s.CveSolicitante = es.CveSolicitante
        LEFT JOIN dbo.CatUnOperativa uo WITH (NOLOCK) ON uo.CveUnOperativa = ISNULL(s.CveUnOperativa, 1)
        WHERE es.Colocado = '1'
          AND YEAR(ISNULL(es.FechaCol, es.FechaEnvio)) = @Anio
          AND MONTH(ISNULL(es.FechaCol, es.FechaEnvio)) <= @MesCorte
    )
    SELECT
        COALESCE(a.Mes, c.Mes) AS Mes,
        COALESCE(a.Municipio, c.Municipio) AS Municipio,
        ISNULL(a.AmM, 0) AS AdultosMayoresM, ISNULL(a.AmH, 0) AS AdultosMayoresH,
        ISNULL(a.DisM, 0) AS DiscapacitadosM, ISNULL(a.DisH, 0) AS DiscapacitadosH,
        ISNULL(a.MigM, 0) AS MigrantesM, ISNULL(a.MigH, 0) AS MigrantesH,
        ISNULL(c.AmM, 0) AS ColAdultosMayoresM, ISNULL(c.AmH, 0) AS ColAdultosMayoresH,
        ISNULL(c.DisM, 0) AS ColDiscapacitadosM, ISNULL(c.DisH, 0) AS ColDiscapacitadosH,
        ISNULL(c.MigM, 0) AS ColMigrantesM, ISNULL(c.MigH, 0) AS ColMigrantesH
    FROM (
        SELECT Mes, Municipio,
            SUM(CASE WHEN EsAdultoMayor = 1 AND CveSexo = 2 THEN 1 ELSE 0 END) AS AmM,
            SUM(CASE WHEN EsAdultoMayor = 1 AND CveSexo = 1 THEN 1 ELSE 0 END) AS AmH,
            SUM(CASE WHEN EsDiscapacitado = 1 AND CveSexo = 2 THEN 1 ELSE 0 END) AS DisM,
            SUM(CASE WHEN EsDiscapacitado = 1 AND CveSexo = 1 THEN 1 ELSE 0 END) AS DisH,
            SUM(CASE WHEN EsMigrante = 1 AND CveSexo = 2 THEN 1 ELSE 0 END) AS MigM,
            SUM(CASE WHEN EsMigrante = 1 AND CveSexo = 1 THEN 1 ELSE 0 END) AS MigH
        FROM AtendidosAE
        WHERE EsAdultoMayor = 1 OR EsDiscapacitado = 1 OR EsMigrante = 1
        GROUP BY Mes, Municipio
    ) a
    FULL OUTER JOIN (
        SELECT Mes, Municipio,
            SUM(CASE WHEN EsAdultoMayor = 1 AND CveSexo = 2 THEN 1 ELSE 0 END) AS AmM,
            SUM(CASE WHEN EsAdultoMayor = 1 AND CveSexo = 1 THEN 1 ELSE 0 END) AS AmH,
            SUM(CASE WHEN EsDiscapacitado = 1 AND CveSexo = 2 THEN 1 ELSE 0 END) AS DisM,
            SUM(CASE WHEN EsDiscapacitado = 1 AND CveSexo = 1 THEN 1 ELSE 0 END) AS DisH,
            SUM(CASE WHEN EsMigrante = 1 AND CveSexo = 2 THEN 1 ELSE 0 END) AS MigM,
            SUM(CASE WHEN EsMigrante = 1 AND CveSexo = 1 THEN 1 ELSE 0 END) AS MigH
        FROM ColocadosAE
        WHERE EsAdultoMayor = 1 OR EsDiscapacitado = 1 OR EsMigrante = 1
        GROUP BY Mes, Municipio
    ) c ON a.Mes = c.Mes AND a.Municipio = c.Municipio;

    -- =========================================================================
    -- 3. BOLSA DE TRABAJO (Por Mes y Oficina)
    -- =========================================================================
    ;WITH VacPorMes AS (
        SELECT
            MONTH(v.Fecha) AS Mes,
            CASE
                WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
                WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
                WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
                WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
                ELSE 'Tuxtla Gutiérrez'
            END AS Municipio,
            COUNT(*) AS NumVacantes,
            SUM(ISNULL(v.NoPlazas, 1)) AS PlazasAsociadas
        FROM dbo.Vacantes v WITH (NOLOCK)
        LEFT JOIN dbo.CatUnOperativa uo WITH (NOLOCK) ON uo.CveUnOperativa = ISNULL(v.CveUnOpertiva, 1)
        WHERE YEAR(v.Fecha) = @Anio AND MONTH(v.Fecha) <= @MesCorte
        GROUP BY MONTH(v.Fecha),
            CASE
                WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
                WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
                WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
                WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
                ELSE 'Tuxtla Gutiérrez'
            END
    ),
    AtendidosBT AS (
        SELECT
            MONTH(a.Fecha) AS Mes,
            CASE
                WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
                WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
                WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
                WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
                ELSE 'Tuxtla Gutiérrez'
            END AS Municipio,
            SUM(CASE WHEN s.CveSexo = 2 THEN 1 ELSE 0 END) AS AtendidosM,
            SUM(CASE WHEN s.CveSexo = 1 THEN 1 ELSE 0 END) AS AtendidosH
        FROM dbo.AtencionSolicitante a WITH (NOLOCK)
        INNER JOIN dbo.Solicitante s WITH (NOLOCK) ON s.CveSolicitante = a.CveSolicitante
        LEFT JOIN dbo.CatUnOperativa uo WITH (NOLOCK) ON uo.CveUnOperativa = ISNULL(s.CveUnOperativa, 1)
        WHERE YEAR(a.Fecha) = @Anio AND MONTH(a.Fecha) <= @MesCorte
        GROUP BY MONTH(a.Fecha),
            CASE
                WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
                WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
                WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
                WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
                ELSE 'Tuxtla Gutiérrez'
            END
    ),
    ColocadosBT AS (
        SELECT
            MONTH(ISNULL(es.FechaCol, es.FechaEnvio)) AS Mes,
            CASE
                WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
                WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
                WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
                WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
                ELSE 'Tuxtla Gutiérrez'
            END AS Municipio,
            SUM(CASE WHEN s.CveSexo = 2 THEN 1 ELSE 0 END) AS ColocadosM,
            SUM(CASE WHEN s.CveSexo = 1 THEN 1 ELSE 0 END) AS ColocadosH
        FROM dbo.EnvioSeguimiento es WITH (NOLOCK)
        INNER JOIN dbo.Solicitante s WITH (NOLOCK) ON s.CveSolicitante = es.CveSolicitante
        LEFT JOIN dbo.CatUnOperativa uo WITH (NOLOCK) ON uo.CveUnOperativa = ISNULL(s.CveUnOperativa, 1)
        WHERE es.Colocado = '1'
          AND YEAR(ISNULL(es.FechaCol, es.FechaEnvio)) = @Anio
          AND MONTH(ISNULL(es.FechaCol, es.FechaEnvio)) <= @MesCorte
        GROUP BY MONTH(ISNULL(es.FechaCol, es.FechaEnvio)),
            CASE
                WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
                WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
                WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
                WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
                ELSE 'Tuxtla Gutiérrez'
            END
    )
    SELECT
        COALESCE(v.Mes, a.Mes, c.Mes) AS Mes,
        COALESCE(v.Municipio, a.Municipio, c.Municipio) AS Municipio,
        ISNULL(v.NumVacantes, 0) AS NumVacantes,
        ISNULL(v.PlazasAsociadas, 0) AS PlazasAsociadas,
        ISNULL(a.AtendidosM, 0) AS AtendidosM,
        ISNULL(a.AtendidosH, 0) AS AtendidosH,
        ISNULL(c.ColocadosM, 0) AS ColocadosM,
        ISNULL(c.ColocadosH, 0) AS ColocadosH
    FROM VacPorMes v
    FULL OUTER JOIN AtendidosBT a ON v.Mes = a.Mes AND v.Municipio = a.Municipio
    FULL OUTER JOIN ColocadosBT c ON COALESCE(v.Mes, a.Mes) = c.Mes AND COALESCE(v.Municipio, a.Municipio) = c.Municipio;

    -- =========================================================================
    -- 4. TALLERES PARA EMPLEADORES (Por Mes y Oficina)
    -- =========================================================================
    SELECT
        MONTH(ev.FechaEvento) AS Mes,
        CASE
            WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
            WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
            WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
            WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
            ELSE 'Tuxtla Gutiérrez'
        END AS Municipio,
        COUNT(*) AS NumTalleres,
        SUM(ISNULL(ev.AtendidosM, 0)) AS AtendidosM,
        SUM(ISNULL(ev.AtendidosH, 0)) AS AtendidosH,
        SUM(ISNULL(ev.ColocadosM, 0)) AS ColocadosM,
        SUM(ISNULL(ev.ColocadosH, 0)) AS ColocadosH
    FROM dbo.Eventos ev WITH (NOLOCK)
    LEFT JOIN dbo.CatUnOperativa uo WITH (NOLOCK) ON uo.CveUnOperativa = ISNULL(ev.CveUnOperativa, 1)
    WHERE YEAR(ev.FechaEvento) = @Anio AND MONTH(ev.FechaEvento) <= @MesCorte
      AND UPPER(ISNULL(ev.Descripcion, '')) LIKE '%EMPLEADOR%'
    GROUP BY MONTH(ev.FechaEvento),
        CASE
            WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
            WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
            WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
            WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
            ELSE 'Tuxtla Gutiérrez'
        END;

    -- =========================================================================
    -- 5. TALLERES PARA BUSCADORES DE EMPLEO (Por Mes y Oficina)
    -- =========================================================================
    SELECT
        MONTH(ev.FechaEvento) AS Mes,
        CASE
            WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
            WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
            WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
            WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
            ELSE 'Tuxtla Gutiérrez'
        END AS Municipio,
        COUNT(*) AS NumTalleres,
        SUM(ISNULL(ev.AtendidosM, 0)) AS AtendidosM,
        SUM(ISNULL(ev.AtendidosH, 0)) AS AtendidosH,
        SUM(ISNULL(ev.ColocadosM, 0)) AS ColocadosM,
        SUM(ISNULL(ev.ColocadosH, 0)) AS ColocadosH
    FROM dbo.Eventos ev WITH (NOLOCK)
    LEFT JOIN dbo.CatUnOperativa uo WITH (NOLOCK) ON uo.CveUnOperativa = ISNULL(ev.CveUnOperativa, 1)
    WHERE YEAR(ev.FechaEvento) = @Anio AND MONTH(ev.FechaEvento) <= @MesCorte
      AND ev.CveTipoEvento = 4
      AND UPPER(ISNULL(ev.Descripcion, '')) NOT LIKE '%EMPLEADOR%'
    GROUP BY MONTH(ev.FechaEvento),
        CASE
            WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
            WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
            WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
            WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
            ELSE 'Tuxtla Gutiérrez'
        END;

    -- =========================================================================
    -- 6. FERIAS DE EMPLEO, DÍAS POR EL EMPLEO Y RECLUTAMIENTOS (Por Mes y Evento)
    -- =========================================================================
    SELECT
        MONTH(ev.FechaEvento) AS Mes,
        ev.CveEvento,
        ISNULL(ev.Descripcion, 'Evento SNE') AS Evento,
        CASE
            WHEN uo.Nombre LIKE '%COMIT%' THEN 'Comitán de Domínguez'
            WHEN uo.Nombre LIKE '%PALENQUE%' THEN 'Palenque'
            WHEN uo.Nombre LIKE '%CRIST%' THEN 'San Cristóbal de Las Casas'
            WHEN uo.Nombre LIKE '%TAPACHULA%' THEN 'Tapachula'
            ELSE 'Tuxtla Gutiérrez'
        END AS Municipio,
        CASE
            WHEN UPPER(ISNULL(ev.Descripcion, '')) LIKE '%RECLUTAMIENTO%' THEN 'Reclutamientos'
            WHEN ev.CveTipoEvento = 3 OR UPPER(ISNULL(ev.Descripcion, '')) LIKE '%DIA POR EL EMPLEO%' OR UPPER(ISNULL(ev.Descripcion, '')) LIKE '%DÍA POR EL EMPLEO%' THEN 'Días por el Empleo'
            ELSE 'Ferias'
        END AS TipoCategoria,
        ISNULL(ev.AtendidosM, 0) AS AtendidosM,
        ISNULL(ev.AtendidosH, 0) AS AtendidosH,
        ISNULL(ev.ColocadosM, 0) AS ColocadosM,
        ISNULL(ev.ColocadosH, 0) AS ColocadosH
    FROM dbo.Eventos ev WITH (NOLOCK)
    LEFT JOIN dbo.CatUnOperativa uo WITH (NOLOCK) ON uo.CveUnOperativa = ISNULL(ev.CveUnOperativa, 1)
    WHERE YEAR(ev.FechaEvento) = @Anio AND MONTH(ev.FechaEvento) <= @MesCorte
      AND ev.CveTipoEvento IN (1, 2, 3)
    ORDER BY ev.FechaEvento, ev.CveEvento;
END
GO
