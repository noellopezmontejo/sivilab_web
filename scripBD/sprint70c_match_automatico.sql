-- ==============================================================================
-- SPRINT 70C: ESTRATEGIA DE MATCH SNE AUTOMÁTICO Y CARTERA INMEDIATA
-- Sistema SIVILAB - Servicio Nacional de Empleo (SNE) Chiapas
-- Descripción: Stored Procedure para calcular candidatos compatibles en la
--              base de Solicitantes al registrar o validar una vacante.
-- ==============================================================================

USE [dbempleos];
GO

PRINT 'Iniciando Sprint 70C: Match Automático SNE...';
GO

-- ==============================================================================
-- STORED PROCEDURE: sp_Public_ObtenerCandidatosCompatibles
-- Busca candidatos activos en Solicitante con filtros opcionales de municipio,
-- escolaridad mínima y palabra clave de puesto/habilidades.
-- Devuelve:
--   Result Set 1: TotalCompatibles (COUNT)
--   Result Set 2: Información general resumida (TOP 10) de candidatos compatibles
-- ==============================================================================
CREATE OR ALTER PROCEDURE [dbo].[sp_Public_ObtenerCandidatosCompatibles]
    @CveMunicipio   INT           = NULL,
    @CveEscolaridad INT           = NULL,
    @PuestoKeyword  NVARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SET @PuestoKeyword = NULLIF(LTRIM(RTRIM(@PuestoKeyword)), '');
    IF @CveMunicipio <= 0 SET @CveMunicipio = NULL;
    IF @CveEscolaridad <= 0 SET @CveEscolaridad = NULL;

    -- 1. Conteo total de candidatos compatibles activos
    SELECT COUNT(1) AS TotalCompatibles
    FROM [dbo].[Solicitante] s WITH (NOLOCK)
    WHERE ISNULL(s.Estatus, 'A') IN ('A', '1')
      AND (@CveMunicipio IS NULL OR s.CveMunicipio = @CveMunicipio)
      AND (@CveEscolaridad IS NULL OR ISNULL(s.CveEscolaridad, 0) >= @CveEscolaridad)
      AND (
          @PuestoKeyword IS NULL
          OR EXISTS (
              SELECT 1
              FROM [dbo].[SolicitantesExperiencias] se WITH (NOLOCK)
              WHERE se.CveSolicitante = s.CveSolicitante
                AND se.PuestoAnterior LIKE '%' + @PuestoKeyword + '%'
          )
          OR EXISTS (
              SELECT 1
              FROM [dbo].[Solicitudes] sol WITH (NOLOCK)
              WHERE sol.CveSolicitante = s.CveSolicitante
                AND sol.PuestoSol LIKE '%' + @PuestoKeyword + '%'
          )
          OR s.Habilidades LIKE '%' + @PuestoKeyword + '%'
      );

    -- 2. Información general resumida de muestra (máximo 10 registros, sin datos personales sensibles)
    SELECT TOP 10
        s.CveSolicitante,
        LTRIM(RTRIM(
            ISNULL(LEFT(LTRIM(s.Nombre), 1), '') + '*** ' +
            ISNULL(LEFT(LTRIM(s.Paterno), 1), '') + '***'
        )) AS Iniciales,
        ISNULL(m.Nombre, 'Chiapas') AS MunicipioNombre,
        ISNULL(esc.Descripcion, 'No especificada') AS Escolaridad,
        ISNULL(
            (
                SELECT TOP 1 sol.PuestoSol
                FROM [dbo].[Solicitudes] sol WITH (NOLOCK)
                WHERE sol.CveSolicitante = s.CveSolicitante
                ORDER BY sol.CveSolicitud DESC
            ),
            ISNULL(
                (
                    SELECT TOP 1 se.PuestoAnterior
                    FROM [dbo].[SolicitantesExperiencias] se WITH (NOLOCK)
                    WHERE se.CveSolicitante = s.CveSolicitante
                    ORDER BY se.Id DESC
                ),
                'Perfil general'
            )
        ) AS PuestoInteres,
        s.Fecha_Alta AS FechaRegistro
    FROM [dbo].[Solicitante] s WITH (NOLOCK)
    LEFT JOIN [dbo].[CatMunicipios] m WITH (NOLOCK) ON s.CveMunicipio = m.CveMunicipios
    LEFT JOIN [dbo].[CatEscolaridad] esc WITH (NOLOCK) ON s.CveEscolaridad = esc.CveEscolaridad
    WHERE ISNULL(s.Estatus, 'A') IN ('A', '1')
      AND (@CveMunicipio IS NULL OR s.CveMunicipio = @CveMunicipio)
      AND (@CveEscolaridad IS NULL OR ISNULL(s.CveEscolaridad, 0) >= @CveEscolaridad)
      AND (
          @PuestoKeyword IS NULL
          OR EXISTS (
              SELECT 1
              FROM [dbo].[SolicitantesExperiencias] se WITH (NOLOCK)
              WHERE se.CveSolicitante = s.CveSolicitante
                AND se.PuestoAnterior LIKE '%' + @PuestoKeyword + '%'
          )
          OR EXISTS (
              SELECT 1
              FROM [dbo].[Solicitudes] sol WITH (NOLOCK)
              WHERE sol.CveSolicitante = s.CveSolicitante
                AND sol.PuestoSol LIKE '%' + @PuestoKeyword + '%'
          )
          OR s.Habilidades LIKE '%' + @PuestoKeyword + '%'
      )
    ORDER BY s.CveSolicitante DESC;
END
GO

PRINT '  - Stored Procedure sp_Public_ObtenerCandidatosCompatibles creado/actualizado exitosamente.';
GO
