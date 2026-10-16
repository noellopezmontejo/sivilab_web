USE [dbempleos]
GO

IF OBJECT_ID('dbo.sp_GetAllConsejerosGamification', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetAllConsejerosGamification;
GO

CREATE PROCEDURE [dbo].[sp_GetAllConsejerosGamification]
    @StartDate DATE = NULL,
    @EndDate DATE = NULL,
    @Activo INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- Defaults for dates (Current month if not specified)
    IF @StartDate IS NULL SET @StartDate = DATEADD(month, DATEDIFF(month, 0, GETDATE()), 0);
    IF @EndDate IS NULL SET @EndDate = EOMONTH(GETDATE());

    -- Calcular puntos de todos los consejeros en el sistema
    WITH ConsejerosStats AS (
        SELECT 
            U.user_name AS Username,
            U.nombre AS Nombre,
            O.Nombre AS Oficina,
            U.Activo AS Activo,
            (
                SELECT COUNT(*) FROM dbo.AtencionSolicitante A 
                WHERE (A.CveUser = U.CveUser OR RTRIM(LTRIM(A.Consejera)) = RTRIM(LTRIM(U.user_name)))
                  AND CAST(A.Fecha AS DATE) >= @StartDate AND CAST(A.Fecha AS DATE) <= @EndDate
            ) * 5 AS PuntosAtencion,
            (
                SELECT COUNT(*) FROM dbo.EnvioSeguimiento E 
                WHERE (RTRIM(LTRIM(E.CveConsejeroEnvio)) = RTRIM(LTRIM(U.user_name)) OR E.CveConsejeroEnvio = U.Nombre)
                  AND CAST(E.FechaEnvio AS DATE) >= @StartDate AND CAST(E.FechaEnvio AS DATE) <= @EndDate
            ) * 10 AS PuntosVinculacion,
            (
                SELECT COUNT(*) FROM dbo.EnvioSeguimiento E 
                WHERE (RTRIM(LTRIM(E.CveConsejeroEnvio)) = RTRIM(LTRIM(U.user_name)) OR E.CveConsejeroEnvio = U.Nombre)
                  AND (E.Status = 4 OR E.Colocado = 'S')
                  AND CAST(E.FechaEnvio AS DATE) >= @StartDate AND CAST(E.FechaEnvio AS DATE) <= @EndDate
            ) * 50 AS PuntosColocacion,
            (
                SELECT COUNT(*) FROM dbo.Solicitante S 
                WHERE (RTRIM(LTRIM(S.user_name)) = RTRIM(LTRIM(U.user_name)) OR S.user_name = U.Nombre)
                  AND CAST(S.Fecha_Alta AS DATE) >= @StartDate AND CAST(S.Fecha_Alta AS DATE) <= @EndDate
                  AND Rfc IS NOT NULL AND Curp IS NOT NULL AND Email IS NOT NULL AND CveEscolaridad IS NOT NULL AND Habilidades IS NOT NULL AND Fechanac IS NOT NULL
            ) * 15 AS PuntosExpediente,
            (
                SELECT COUNT(*) FROM dbo.AtencionSolicitante A 
                WHERE (A.CveUser = U.CveUser OR RTRIM(LTRIM(A.Consejera)) = RTRIM(LTRIM(U.user_name)))
                  AND CAST(A.Fecha AS DATE) >= @StartDate AND CAST(A.Fecha AS DATE) <= @EndDate
            ) AS AtencionesTotales,
            (
                SELECT COUNT(*) FROM dbo.EnvioSeguimiento E 
                WHERE (RTRIM(LTRIM(E.CveConsejeroEnvio)) = RTRIM(LTRIM(U.user_name)) OR E.CveConsejeroEnvio = U.Nombre)
                  AND CAST(E.FechaEnvio AS DATE) >= @StartDate AND CAST(E.FechaEnvio AS DATE) <= @EndDate
            ) AS VinculacionesTotales,
            (
                SELECT COUNT(*) FROM dbo.EnvioSeguimiento E 
                WHERE (RTRIM(LTRIM(E.CveConsejeroEnvio)) = RTRIM(LTRIM(U.user_name)) OR E.CveConsejeroEnvio = U.Nombre)
                  AND (E.Status = 4 OR E.Colocado = 'S')
                  AND CAST(E.FechaEnvio AS DATE) >= @StartDate AND CAST(E.FechaEnvio AS DATE) <= @EndDate
            ) AS ColocacionesTotales,
            (
                SELECT COUNT(*) FROM dbo.Solicitante S 
                WHERE (RTRIM(LTRIM(S.user_name)) = RTRIM(LTRIM(U.user_name)) OR S.user_name = U.Nombre)
                  AND CAST(S.Fecha_Alta AS DATE) >= @StartDate AND CAST(S.Fecha_Alta AS DATE) <= @EndDate
                  AND Rfc IS NOT NULL AND Curp IS NOT NULL AND Email IS NOT NULL AND CveEscolaridad IS NOT NULL AND Habilidades IS NOT NULL AND Fechanac IS NOT NULL
            ) AS ExpedientesPerfectosTotales
        FROM dbo.Users U
        LEFT JOIN dbo.CatUnOperativa O ON U.CveUnOperativa = O.CveUnOperativa
        WHERE (@Activo IS NULL OR U.Activo = @Activo)
          AND U.CveTipoUsuario IN (3, 4) -- SOLO Consejeros (Super Usuario, Usuario)
    )
    SELECT 
        Username,
        Nombre,
        ISNULL(Oficina, 'Oficina No Asignada') AS Oficina,
        (PuntosAtencion + PuntosVinculacion + PuntosColocacion + PuntosExpediente) AS PuntosTotales,
        AtencionesTotales AS Atenciones,
        VinculacionesTotales AS Vinculaciones,
        ColocacionesTotales AS Colocaciones,
        ExpedientesPerfectosTotales AS ExpedientesPerfectos,
        Activo
    FROM ConsejerosStats
    ORDER BY PuntosTotales DESC, Oficina ASC, Nombre ASC;

END
GO

-- Sincronización de Consejera en registros históricos
UPDATE A
SET A.Consejera = RTRIM(LTRIM(U.user_name))
FROM dbo.AtencionSolicitante A
INNER JOIN dbo.Users U ON A.CveUser = U.CveUser
WHERE A.Consejera IS NULL OR A.Consejera = '' OR RTRIM(LTRIM(A.Consejera)) <> RTRIM(LTRIM(U.user_name));
GO
