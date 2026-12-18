-- Sprint 77: Historial y Reporte de Certificaciones (Empresas, Ofertas y Candidatos)
-- Registra quién certificó, modificó o revocó cada certificación.

IF OBJECT_ID('dbo.CertificacionHistorial', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.CertificacionHistorial (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        TipoEntidad NVARCHAR(20) NOT NULL,      -- 'EMPRESA' | 'OFERTA' | 'CANDIDATO'
        EntidadId INT NOT NULL,
        NombreEntidad NVARCHAR(250) NOT NULL,
        EmpresaNombre NVARCHAR(250) NULL,
        Certificacion NVARCHAR(50) NOT NULL,    -- 'BUET' | 'BOLSA_INTERNA' | 'SOLO_COLOCACION' | 'REVOCADA'
        Accion NVARCHAR(30) NOT NULL,           -- 'CERTIFICADA' | 'MODIFICADA' | 'REVOCADA'
        CveUser INT NULL,
        UsuarioValidador NVARCHAR(150) NOT NULL,
        FechaRegistro DATETIME NOT NULL DEFAULT(GETDATE())
    );

    CREATE INDEX IX_CertificacionHistorial_Fecha_Tipo
        ON dbo.CertificacionHistorial (FechaRegistro DESC, TipoEntidad);

    CREATE INDEX IX_CertificacionHistorial_Entidad
        ON dbo.CertificacionHistorial (TipoEntidad, EntidadId, Id DESC);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_Certificacion_RegistrarMovimiento
    @TipoEntidad NVARCHAR(20),
    @EntidadId INT,
    @NombreEntidad NVARCHAR(250),
    @EmpresaNombre NVARCHAR(250) = NULL,
    @Certificacion NVARCHAR(50),
    @CveUser INT = NULL,
    @UsuarioValidador NVARCHAR(150)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Accion NVARCHAR(30);

    IF @Certificacion = 'REVOCADA'
    BEGIN
        SET @Accion = 'REVOCADA';
    END
    ELSE IF EXISTS (
        SELECT 1
        FROM dbo.CertificacionHistorial WITH (NOLOCK)
        WHERE TipoEntidad = @TipoEntidad AND EntidadId = @EntidadId
    )
    BEGIN
        SET @Accion = 'MODIFICADA';
    END
    ELSE
    BEGIN
        SET @Accion = 'CERTIFICADA';
    END

    INSERT INTO dbo.CertificacionHistorial (
        TipoEntidad,
        EntidadId,
        NombreEntidad,
        EmpresaNombre,
        Certificacion,
        Accion,
        CveUser,
        UsuarioValidador,
        FechaRegistro
    )
    VALUES (
        UPPER(LTRIM(RTRIM(@TipoEntidad))),
        @EntidadId,
        ISNULL(NULLIF(LTRIM(RTRIM(@NombreEntidad)), ''), CONCAT(@TipoEntidad, ' #', @EntidadId)),
        NULLIF(LTRIM(RTRIM(@EmpresaNombre)), ''),
        UPPER(LTRIM(RTRIM(@Certificacion))),
        @Accion,
        @CveUser,
        ISNULL(NULLIF(LTRIM(RTRIM(@UsuarioValidador)), ''), 'Sistema'),
        GETDATE()
    );
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_Admin_ReporteCertificaciones
    @TipoEntidad NVARCHAR(20) = NULL,
    @Certificacion NVARCHAR(50) = NULL,
    @Busqueda NVARCHAR(150) = NULL,
    @FechaInicio DATE = NULL,
    @FechaFin DATE = NULL,
    @Top INT = 500
AS
BEGIN
    SET NOCOUNT ON;

    IF @Top IS NULL OR @Top <= 0 OR @Top > 2000
        SET @Top = 500;

    DECLARE @BusquedaClean NVARCHAR(150) = NULLIF(LTRIM(RTRIM(@Busqueda)), '');
    DECLARE @TipoClean NVARCHAR(20) = NULLIF(UPPER(LTRIM(RTRIM(@TipoEntidad))), '');
    DECLARE @CertClean NVARCHAR(50) = NULLIF(UPPER(LTRIM(RTRIM(@Certificacion))), '');

    SELECT TOP (@Top)
        h.Id,
        h.TipoEntidad,
        h.EntidadId,
        h.NombreEntidad,
        ISNULL(h.EmpresaNombre, CASE WHEN h.TipoEntidad = 'EMPRESA' THEN h.NombreEntidad ELSE '' END) AS EmpresaNombre,
        h.Certificacion,
        h.Accion,
        h.CveUser,
        h.UsuarioValidador,
        h.FechaRegistro
    FROM dbo.CertificacionHistorial h WITH (NOLOCK)
    WHERE (@TipoClean IS NULL OR @TipoClean = 'TODOS' OR h.TipoEntidad = @TipoClean)
      AND (@CertClean IS NULL OR @CertClean = 'TODAS' OR h.Certificacion = @CertClean)
      AND (@FechaInicio IS NULL OR CAST(h.FechaRegistro AS DATE) >= @FechaInicio)
      AND (@FechaFin IS NULL OR CAST(h.FechaRegistro AS DATE) <= @FechaFin)
      AND (
            @BusquedaClean IS NULL
            OR h.NombreEntidad LIKE '%' + @BusquedaClean + '%'
            OR ISNULL(h.EmpresaNombre, '') LIKE '%' + @BusquedaClean + '%'
            OR h.UsuarioValidador LIKE '%' + @BusquedaClean + '%'
            OR CAST(h.EntidadId AS NVARCHAR(20)) = @BusquedaClean
          )
    ORDER BY h.FechaRegistro DESC, h.Id DESC;
END
GO
