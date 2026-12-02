-- =====================================================================
-- Sprint 72: Notificaciones por Unidad Operativa (lugar/CP/municipio)
--            y listado/gestión de Postulaciones entrantes de BUET
-- =====================================================================

IF OBJECT_ID('dbo.sp_Bue_Buzon_NotificarPorUbicacion', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Bue_Buzon_NotificarPorUbicacion;
GO

CREATE PROCEDURE dbo.sp_Bue_Buzon_NotificarPorUbicacion
    @Mensaje NVARCHAR(MAX),
    @Enlace NVARCHAR(500) = '/validacion?tab=entrantes_buet',
    @CodigoPostal VARCHAR(10) = NULL,
    @CveMunicipio INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CveUnOperativa INT = NULL;
    DECLARE @CpLimpio VARCHAR(10) = NULLIF(LTRIM(RTRIM(@CodigoPostal)), '');

    IF @CveMunicipio IS NOT NULL AND @CveMunicipio > 0
    BEGIN
        SELECT TOP 1 @CveUnOperativa = CveUnOperativa
        FROM MunicipiosUnidades
        WHERE CveMunicipio = @CveMunicipio;
    END

    IF @CveUnOperativa IS NULL AND @CpLimpio IS NOT NULL
    BEGIN
        SELECT TOP 1 @CveUnOperativa = mu.CveUnOperativa
        FROM CatColoniaCS c
        INNER JOIN MunicipiosUnidades mu ON c.CveMunicipio = mu.CveMunicipio
        WHERE LTRIM(RTRIM(c.CP)) = @CpLimpio;
    END

    IF @CveUnOperativa IS NOT NULL
    BEGIN
        INSERT INTO NotificacionConsejero (CveUser, Mensaje, Fecha, Leida, Enlace)
        SELECT DISTINCT u.CveUser, @Mensaje, GETDATE(), 0, ISNULL(@Enlace, '/validacion?tab=entrantes_buet')
        FROM Users u
        WHERE u.Activo = 1
          AND (
              u.CveUnOperativa = @CveUnOperativa
              OR (u.CveUnOperativa IS NULL AND (u.Rol LIKE '%Admin%' OR u.IdRol = 1))
          );
    END
    ELSE
    BEGIN
        INSERT INTO NotificacionConsejero (CveUser, Mensaje, Fecha, Leida, Enlace)
        SELECT DISTINCT u.CveUser, @Mensaje, GETDATE(), 0, ISNULL(@Enlace, '/validacion?tab=entrantes_buet')
        FROM Users u
        WHERE u.Activo = 1
          AND (u.Rol LIKE '%Admin%' OR u.Rol LIKE '%Consejero%' OR u.IdRol = 1 OR u.tipo = 4);
    END

    SELECT @CveUnOperativa AS CveUnOperativaNotificada;
END
GO

IF OBJECT_ID('dbo.sp_Bue_Buzon_ListarPostulaciones', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Bue_Buzon_ListarPostulaciones;
GO

CREATE PROCEDURE dbo.sp_Bue_Buzon_ListarPostulaciones
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        p.IdBuzon,
        ISNULL(p.CorrelationId, '') AS CorrelationId,
        ISNULL(p.IdPostulacionBuet, '') AS IdPostulacionBuet,
        ISNULL(p.VacanteIdBuet, '') AS VacanteIdBuet,
        ISNULL(p.CandidatoIdBuet, '') AS CandidatoIdBuet,
        ISNULL(p.EstatusPostulacion, 'ENVIADO') AS EstatusPostulacion,
        ISNULL(p.RawJson, '{}') AS RawJson,
        ISNULL(p.Estado, 'Pendiente') AS Estado,
        ISNULL(p.FechaRecepcion, GETDATE()) AS FechaRecepcion,
        v.CveVacante,
        ISNULL(v.PuestoOfrecido, '') AS PuestoOfrecido,
        e.Nombre AS EmpresaNombre,
        s.CveSolicitante,
        LTRIM(RTRIM(ISNULL(s.Nombre, '') + ' ' + ISNULL(s.Paterno, '') + ' ' + ISNULL(s.Materno, ''))) AS CandidatoNombre,
        ISNULL(s.Curp, '') AS CandidatoCurp
    FROM BuzonBuetPostulaciones p
    LEFT JOIN Vacantes v ON TRY_CAST(v.NoVacante AS VARCHAR(100)) = p.VacanteIdBuet
    LEFT JOIN CatEmpresas e ON e.CveEmpresa = v.CveEmpresa
    LEFT JOIN Solicitante s ON TRY_CAST(s.NoCandidato AS VARCHAR(100)) = p.CandidatoIdBuet
    ORDER BY p.FechaRecepcion DESC, p.IdBuzon DESC;
END
GO

IF OBJECT_ID('dbo.sp_Bue_Buzon_ActualizarEstatusPostulacion', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Bue_Buzon_ActualizarEstatusPostulacion;
GO

CREATE PROCEDURE dbo.sp_Bue_Buzon_ActualizarEstatusPostulacion
    @IdBuzon INT,
    @Estado NVARCHAR(50),
    @Usuario NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE BuzonBuetPostulaciones
    SET Estado = @Estado,
        ProcesadoPor = ISNULL(@Usuario, ProcesadoPor),
        FechaProcesamiento = GETDATE()
    WHERE IdBuzon = @IdBuzon;
END
GO
