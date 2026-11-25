-- ==============================================================================
-- SPRINT 70D: SEGUIMIENTO PÚBLICO PARA EMPRESAS (SOLICITUD + VACANTE + EMPRESA)
-- Permite a una empresa consultar el estatus de su solicitud exprés,
-- su registro como empresa y el estado de su vacante publicada en SIVILAB.
-- ==============================================================================

USE [dbempleos];
GO

-- 1. Agregar columnas de vinculación a SolicitudesEmpresaPublica si no existen
IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'SolicitudesEmpresaPublica')
BEGIN
    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('SolicitudesEmpresaPublica') AND name = 'CveEmpresa')
        ALTER TABLE [dbo].[SolicitudesEmpresaPublica] ADD [CveEmpresa] INT NULL;

    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('SolicitudesEmpresaPublica') AND name = 'CveVacante')
        ALTER TABLE [dbo].[SolicitudesEmpresaPublica] ADD [CveVacante] INT NULL;

    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('SolicitudesEmpresaPublica') AND name = 'ObservacionesConsejero')
        ALTER TABLE [dbo].[SolicitudesEmpresaPublica] ADD [ObservacionesConsejero] NVARCHAR(500) NULL;

    PRINT '  - Columnas de vinculación verificadas en SolicitudesEmpresaPublica.';
END
GO

-- 2. Actualizar SP de actualización de estatus para soportar vinculación de Vacante/Empresa
CREATE OR ALTER PROCEDURE [dbo].[sp_Consejero_ActualizarEstatusSolicitudEmpresa]
    @IdSolicitud            INT,
    @Estatus                VARCHAR(30),
    @AtendidoPor            NVARCHAR(100) = NULL,
    @CveVacante             INT           = NULL,
    @CveEmpresa             INT           = NULL,
    @ObservacionesConsejero NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[SolicitudesEmpresaPublica]
    SET
        [Estatus]                = @Estatus,
        [AtendidoPor]            = ISNULL(@AtendidoPor, [AtendidoPor]),
        [FechaAtencion]          = GETDATE(),
        [CveVacante]             = ISNULL(@CveVacante, [CveVacante]),
        [CveEmpresa]             = ISNULL(@CveEmpresa, [CveEmpresa]),
        [ObservacionesConsejero] = ISNULL(@ObservacionesConsejero, [ObservacionesConsejero])
    WHERE [IdSolicitud] = @IdSolicitud;

    SELECT @@ROWCOUNT AS FilasAfectadas;
END
GO

-- 3. Actualizar SP de listado para incluir CveVacante, CveEmpresa y ObservacionesConsejero
CREATE OR ALTER PROCEDURE [dbo].[sp_Consejero_ListarSolicitudesEmpresa]
    @Estatus            VARCHAR(30) = NULL,
    @Pagina             INT         = 1,
    @RegistrosPorPagina INT         = 50
AS
BEGIN
    SET NOCOUNT ON;

    IF @Pagina < 1 SET @Pagina = 1;
    IF @RegistrosPorPagina < 1 SET @RegistrosPorPagina = 50;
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
        s.[CveEmpresa],
        s.[CveVacante],
        s.[ObservacionesConsejero],
        COUNT(1) OVER() AS TotalRegistros
    FROM [dbo].[SolicitudesEmpresaPublica] s WITH (NOLOCK)
    WHERE (@Estatus IS NULL OR s.[Estatus] = @Estatus)
    ORDER BY s.[FechaRegistro] DESC
    OFFSET @Offset ROWS
    FETCH NEXT @RegistrosPorPagina ROWS ONLY;
END
GO

-- 4. SP: sp_Public_ConsultarSeguimientoEmpresa
-- Consulta el estado integral de la solicitud, la empresa y la vacante vinculada
CREATE OR ALTER PROCEDURE [dbo].[sp_Public_ConsultarSeguimientoEmpresa]
    @FolioSolicitud VARCHAR(30)
AS
BEGIN
    SET NOCOUNT ON;

    SET @FolioSolicitud = UPPER(LTRIM(RTRIM(@FolioSolicitud)));

    SELECT TOP 1
        s.[IdSolicitud],
        s.[FolioSolicitud],
        s.[NombreEmpresa],
        s.[ContactoNombre],
        s.[Telefono],
        s.[Municipio],
        s.[PuestoOfrecido],
        s.[Salario],
        s.[NoPlazas],
        s.[Giro],
        s.[FechaRegistro],
        s.[Estatus] AS EstatusSolicitud,
        s.[AtendidoPor],
        s.[FechaAtencion],
        s.[ObservacionesConsejero],
        s.[CveEmpresa],
        s.[CveVacante],
        -- Datos de empresa oficial en CatEmpresa (si ya fue vinculada)
        e.[Nombre] AS EmpresaOficialNombre,
        e.[NoEmpresa] AS EmpresaGuid,
        CASE WHEN e.[CveEmpresa] IS NOT NULL THEN 1 ELSE 0 END AS EmpresaRegistrada,
        -- Datos de vacante oficial en Vacantes (si ya fue publicada)
        v.[NoVacante] AS VacanteGuid,
        v.[PuestoOfrecido] AS VacantePuestoOficial,
        v.[Estatus] AS VacanteEstatusCodigo,
        CASE v.[Estatus]
            WHEN 1 THEN 'Activa y Publicada'
            WHEN 2 THEN 'Pausada / En Revisión'
            WHEN 3 THEN 'Colocada / Cerrada'
            WHEN 4 THEN 'Cancelada'
            ELSE CASE WHEN v.[CveVacante] IS NOT NULL THEN 'Registrada' ELSE 'Pendiente de Publicación' END
        END AS VacanteEstatusTexto,
        v.[Salario] AS VacanteSalarioOficial,
        v.[NoPlazas] AS VacantePlazasOficial,
        v.[Vigencia] AS VacanteVigencia,
        -- Postulantes recibidos por QR / Bolsa pública
        CASE 
            WHEN v.[CveVacante] IS NOT NULL THEN (SELECT COUNT(1) FROM PostulacionesPublicas pp WITH (NOLOCK) WHERE pp.CveVacante = v.CveVacante)
            ELSE 0
        END AS TotalPostulacionesQR
    FROM [dbo].[SolicitudesEmpresaPublica] s WITH (NOLOCK)
    LEFT JOIN [dbo].[Vacantes] v WITH (NOLOCK) ON s.[CveVacante] = v.[CveVacante]
    LEFT JOIN [dbo].[CatEmpresa] e WITH (NOLOCK) ON ISNULL(s.[CveEmpresa], v.[CveEmpresa]) = e.[CveEmpresa]
    WHERE UPPER(s.[FolioSolicitud]) = @FolioSolicitud;
END
GO

PRINT 'Sprint 70D completado exitosamente.';
GO
