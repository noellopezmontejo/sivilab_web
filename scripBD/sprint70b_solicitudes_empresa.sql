-- ============================================================
-- SPRINT 70B — Estrategia 3: Formulario Exprés de Empresa
-- Archivo: sprint70b_solicitudes_empresa.sql
-- Descripción: Tabla y SPs para solicitudes de empresas
--              que desean publicar vacantes sin cuenta.
-- ============================================================

USE [dbempleos]
GO

-- ============================================================
-- 1. TABLA: SolicitudesEmpresaPublica
-- ============================================================
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'SolicitudesEmpresaPublica')
BEGIN
    CREATE TABLE [dbo].[SolicitudesEmpresaPublica] (
        [IdSolicitud]     INT            IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [FolioSolicitud]  VARCHAR(30)    NOT NULL DEFAULT ('EMP-' + CONVERT(VARCHAR(8), GETDATE(), 112) + '-' + RIGHT('0000' + CAST(ABS(CHECKSUM(NEWID())) % 9000 + 1000 AS VARCHAR(4)), 4)),
        [NombreEmpresa]   NVARCHAR(200)  NOT NULL,
        [ContactoNombre]  NVARCHAR(150)  NULL,
        [Telefono]        VARCHAR(20)    NOT NULL,
        [Email]           NVARCHAR(150)  NULL,
        [Municipio]       NVARCHAR(100)  NULL,
        [PuestoOfrecido]  NVARCHAR(200)  NULL,
        [Salario]         DECIMAL(10,2)  NULL,
        [NoPlazas]        INT            NOT NULL DEFAULT 1,
        [Descripcion]     NVARCHAR(MAX)  NULL,
        [Giro]            NVARCHAR(200)  NULL,
        [FechaRegistro]   DATETIME       NOT NULL DEFAULT GETDATE(),
        [Estatus]         VARCHAR(30)    NOT NULL DEFAULT 'Nueva',
        [AtendidoPor]     NVARCHAR(100)  NULL,
        [FechaAtencion]   DATETIME       NULL
    );
    PRINT 'Tabla SolicitudesEmpresaPublica creada exitosamente.';
END
ELSE
BEGIN
    PRINT 'Tabla SolicitudesEmpresaPublica ya existe. Omitiendo creación.';
END
GO

-- ============================================================
-- 2. SP: sp_Public_RegistrarSolicitudEmpresa
--    Inserta una solicitud y devuelve el FolioSolicitud.
-- ============================================================
IF OBJECT_ID('dbo.sp_Public_RegistrarSolicitudEmpresa', 'P') IS NOT NULL
    DROP PROCEDURE [dbo].[sp_Public_RegistrarSolicitudEmpresa];
GO

CREATE PROCEDURE [dbo].[sp_Public_RegistrarSolicitudEmpresa]
    @NombreEmpresa  NVARCHAR(200),
    @ContactoNombre NVARCHAR(150) = NULL,
    @Telefono       VARCHAR(20),
    @Email          NVARCHAR(150) = NULL,
    @Municipio      NVARCHAR(100) = NULL,
    @PuestoOfrecido NVARCHAR(200) = NULL,
    @Salario        DECIMAL(10,2) = NULL,
    @NoPlazas       INT           = 1,
    @Descripcion    NVARCHAR(MAX) = NULL,
    @Giro           NVARCHAR(200) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Folio VARCHAR(30);
    DECLARE @IdSolicitud INT;

    -- Generar folio único
    SET @Folio = 'EMP-' + CONVERT(VARCHAR(8), GETDATE(), 112) + '-' + RIGHT('0000' + CAST(ABS(CHECKSUM(NEWID())) % 9000 + 1000 AS VARCHAR(4)), 4);

    INSERT INTO [dbo].[SolicitudesEmpresaPublica]
    (
        [FolioSolicitud], [NombreEmpresa], [ContactoNombre], [Telefono],
        [Email], [Municipio], [PuestoOfrecido], [Salario], [NoPlazas],
        [Descripcion], [Giro], [FechaRegistro], [Estatus]
    )
    VALUES
    (
        @Folio, @NombreEmpresa, @ContactoNombre, @Telefono,
        @Email, @Municipio, @PuestoOfrecido, @Salario, ISNULL(@NoPlazas, 1),
        @Descripcion, @Giro, GETDATE(), 'Nueva'
    );

    SET @IdSolicitud = SCOPE_IDENTITY();

    -- Devolver folio para confirmación al cliente
    SELECT
        @IdSolicitud   AS IdSolicitud,
        @Folio         AS FolioSolicitud,
        @NombreEmpresa AS NombreEmpresa,
        GETDATE()      AS FechaRegistro;
END
GO

-- ============================================================
-- 3. SP: sp_Consejero_ListarSolicitudesEmpresa
--    Lista solicitudes de empresa para los consejeros del SNE.
--    Parámetro @Estatus: 'Nueva' | 'EnAtencion' | 'Atendida' | NULL = todas
-- ============================================================
IF OBJECT_ID('dbo.sp_Consejero_ListarSolicitudesEmpresa', 'P') IS NOT NULL
    DROP PROCEDURE [dbo].[sp_Consejero_ListarSolicitudesEmpresa];
GO

CREATE PROCEDURE [dbo].[sp_Consejero_ListarSolicitudesEmpresa]
    @Estatus    VARCHAR(30) = NULL,
    @Pagina     INT         = 1,
    @RegistrosPorPagina INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Offset INT = (@Pagina - 1) * @RegistrosPorPagina;

    SELECT
        s.[IdSolicitud],
        s.[FolioSolicitud],
        s.[NombreEmpresa],
        s.[ContactoNombre],
        s.[Telefono],
        s.[Email],
        s.[Municipio],
        s.[PuestoOfrecido],
        s.[Salario],
        s.[NoPlazas],
        s.[Descripcion],
        s.[Giro],
        s.[FechaRegistro],
        s.[Estatus],
        s.[AtendidoPor],
        s.[FechaAtencion],
        COUNT(1) OVER() AS TotalRegistros
    FROM [dbo].[SolicitudesEmpresaPublica] s
    WHERE (@Estatus IS NULL OR s.[Estatus] = @Estatus)
    ORDER BY s.[FechaRegistro] DESC
    OFFSET @Offset ROWS
    FETCH NEXT @RegistrosPorPagina ROWS ONLY;
END
GO

PRINT '=== Sprint 70B: SPs de Solicitudes de Empresa creados correctamente. ===';
GO

-- ============================================================
-- 4. SP: sp_Consejero_ActualizarEstatusSolicitudEmpresa
--    Actualiza el estatus de atención de una solicitud exprés.
-- ============================================================
CREATE OR ALTER PROCEDURE [dbo].[sp_Consejero_ActualizarEstatusSolicitudEmpresa]
    @IdSolicitud INT,
    @Estatus     VARCHAR(30),
    @AtendidoPor NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[SolicitudesEmpresaPublica]
    SET
        [Estatus] = @Estatus,
        [AtendidoPor] = ISNULL(@AtendidoPor, [AtendidoPor]),
        [FechaAtencion] = GETDATE()
    WHERE [IdSolicitud] = @IdSolicitud;

    SELECT @@ROWCOUNT AS FilasAfectadas;
END
GO
