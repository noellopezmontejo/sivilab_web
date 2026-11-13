USE dbempleos;
GO

-- =====================================================================================
-- SPRINT 64: STORED PROCEDURES DE BUZÓN BUET UNIFICADO (PULL STAGING + PUSH LOCALES)
-- =====================================================================================

-- 1. Actualización de sp_Bue_Buzon_ListarSolicitantes para incluir tanto Staging BUET como Locales SIVILAB
IF OBJECT_ID('sp_Bue_Buzon_ListarSolicitantes', 'P') IS NOT NULL 
    DROP PROCEDURE sp_Bue_Buzon_ListarSolicitantes;
GO

CREATE PROCEDURE sp_Bue_Buzon_ListarSolicitantes
    @FiltroEstatus NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        Id,
        IdBue,
        CURP,
        NombreCompleto,
        JsonData,
        Estatus,
        FechaRecepcion,
        Reintentos,
        MaxReintentos,
        UltimoError,
        ProximoReintento,
        HashIntegridad,
        Origen
    FROM (
        -- A) Solicitantes Recibidos de BUET (Staging Entrante)
        SELECT 
            p.Id,
            p.IdBue,
            ISNULL(p.CURP, '') AS CURP,
            ISNULL(p.NombreCompleto, 'Candidato BUET') AS NombreCompleto,
            p.JsonData,
            p.Estatus,
            p.FechaRecepcion,
            p.Reintentos,
            p.MaxReintentos,
            p.UltimoError,
            p.ProximoReintento,
            p.HashIntegridad,
            'ENTRANTE_BUET' AS Origen
        FROM Bue_Solicitantes_Pendientes p
        WHERE (@FiltroEstatus IS NULL AND p.Estatus IN ('Pendiente', 'Atorado'))
           OR (@FiltroEstatus IS NOT NULL AND p.Estatus = @FiltroEstatus)

        UNION ALL

        -- B) Solicitantes Locales de SIVILAB con PublicarBUE = 1 (Salientes)
        SELECT 
            s.CveSolicitante AS Id,
            s.CveSolicitante AS IdBue,
            ISNULL(s.Curp, '') AS CURP,
            LTRIM(RTRIM(CONCAT(s.Nombre, ' ', ISNULL(s.ApellidoPaterno, ''), ' ', ISNULL(s.ApellidoMaterno, '')))) AS NombreCompleto,
            (
                SELECT 
                    s.CveSolicitante AS idSivilab, 
                    s.Curp AS curp, 
                    LTRIM(RTRIM(CONCAT(s.Nombre, ' ', ISNULL(s.ApellidoPaterno, ''), ' ', ISNULL(s.ApellidoMaterno, '')))) AS nombreCompleto,
                    s.Email AS email, 
                    s.Telefono AS telefono,
                    s.PublicarBUE AS publicarBUET,
                    CONVERT(VARCHAR(19), s.FechaRegistro, 120) AS fechaRegistro
                FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
            ) AS JsonData,
            'Pendiente de Envío' AS Estatus,
            ISNULL(s.FechaRegistro, GETDATE()) AS FechaRecepcion,
            0 AS Reintentos,
            5 AS MaxReintentos,
            NULL AS UltimoError,
            NULL AS ProximoReintento,
            CONVERT(VARCHAR(64), HASHBYTES('SHA2_256', CONCAT(s.CveSolicitante, s.Curp)), 2) AS HashIntegridad,
            'LOCAL_SIVILAB' AS Origen
        FROM Solicitante s
        WHERE s.PublicarBUE = 1
          AND (@FiltroEstatus IS NULL OR @FiltroEstatus IN ('Pendiente', 'Pendiente de Envío'))
    ) T
    ORDER BY T.FechaRecepcion DESC;
END
GO

-- 2. Stored Procedure para obtener todos los datos locales listos para sincronizar a BUET
IF OBJECT_ID('sp_Bue_ObtenerLocalesPendientesSync', 'P') IS NOT NULL
    DROP PROCEDURE sp_Bue_ObtenerLocalesPendientesSync;
GO

CREATE PROCEDURE sp_Bue_ObtenerLocalesPendientesSync
AS
BEGIN
    SET NOCOUNT ON;

    -- Conjunto 1: Vacantes locales publicables
    SELECT TOP 50
        v.CveVacante AS IdSivilab,
        v.CveEmpresa AS IdEmpresaSivilab,
        v.PuestoOfrecido AS Titulo,
        v.Salario,
        v.NoPlazas,
        v.CveMunicipio,
        v.Fecha AS FechaRegistro
    FROM Vacante v
    WHERE v.PublicarBUE = 1 
      AND (v.Estatus = 1 OR v.Estatus IS NULL)
    ORDER BY v.CveVacante DESC;

    -- Conjunto 2: Solicitantes locales publicables
    SELECT TOP 50
        s.CveSolicitante AS IdSivilab,
        s.Curp,
        LTRIM(RTRIM(CONCAT(s.Nombre, ' ', ISNULL(s.ApellidoPaterno, ''), ' ', ISNULL(s.ApellidoMaterno, '')))) AS Nombre,
        s.Email,
        s.Telefono,
        s.FechaRegistro
    FROM Solicitante s
    WHERE s.PublicarBUE = 1
    ORDER BY s.CveSolicitante DESC;

    -- Conjunto 3: Empresas locales publicables
    SELECT TOP 50
        e.CveEmpresa AS IdSivilab,
        e.RFC,
        e.NombreComercial AS RazonSocial,
        e.Email,
        e.Telefono
    FROM CatEmpresa e
    WHERE e.PublicarBUE = 1
    ORDER BY e.CveEmpresa DESC;
END
GO
