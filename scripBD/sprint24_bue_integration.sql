USE dbempleos;
GO

-- 1. Agregar bandera de Publicación BUE a las tablas oficiales
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[CatEmpresa]') AND name = 'PublicarBUE')
BEGIN
    ALTER TABLE [dbo].[CatEmpresa] ADD PublicarBUE BIT NOT NULL DEFAULT 0;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Vacante]') AND name = 'PublicarBUE')
BEGIN
    ALTER TABLE [dbo].[Vacante] ADD PublicarBUE BIT NOT NULL DEFAULT 0;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Solicitante]') AND name = 'PublicarBUE')
BEGIN
    ALTER TABLE [dbo].[Solicitante] ADD PublicarBUE BIT NOT NULL DEFAULT 0;
END
GO

-- 2. Crear Tablas de Staging (Buzón) para lo que recibimos de BUE
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Bue_Empresas_Pendientes]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Bue_Empresas_Pendientes](
        [Id] [int] IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [IdBue] [int] NOT NULL,
        [RFC] [nvarchar](15) NULL,
        [RazonSocial] [nvarchar](250) NULL,
        [JsonData] [nvarchar](max) NOT NULL, -- Guardamos el payload crudo por seguridad
        [FechaRecepcion] [datetime] NOT NULL DEFAULT GETDATE(),
        [Estatus] [nvarchar](50) NOT NULL DEFAULT 'Pendiente' -- Pendiente, Aprobado, Rechazado
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Bue_Vacantes_Pendientes]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Bue_Vacantes_Pendientes](
        [Id] [int] IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [IdBue] [int] NOT NULL,
        [Titulo] [nvarchar](250) NULL,
        [IdEmpresaSivilab] [int] NULL, -- Si BUE envía vacantes, debe ligarlas a una empresa que ya existe en SIVILAB
        [JsonData] [nvarchar](max) NOT NULL,
        [FechaRecepcion] [datetime] NOT NULL DEFAULT GETDATE(),
        [Estatus] [nvarchar](50) NOT NULL DEFAULT 'Pendiente'
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Bue_Solicitantes_Pendientes]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Bue_Solicitantes_Pendientes](
        [Id] [int] IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [IdBue] [int] NOT NULL,
        [CURP] [nvarchar](18) NULL,
        [NombreCompleto] [nvarchar](250) NULL,
        [JsonData] [nvarchar](max) NOT NULL,
        [FechaRecepcion] [datetime] NOT NULL DEFAULT GETDATE(),
        [Estatus] [nvarchar](50) NOT NULL DEFAULT 'Pendiente'
    );
END
GO

-- 3. Stored Procedures Básicos de Recepción (para que la API de SIVILAB los llame)
IF OBJECT_ID('sp_Bue_RecibirEmpresa', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_RecibirEmpresa;
GO
CREATE PROCEDURE sp_Bue_RecibirEmpresa
    @IdBue INT,
    @RFC NVARCHAR(15),
    @RazonSocial NVARCHAR(250),
    @JsonData NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO Bue_Empresas_Pendientes (IdBue, RFC, RazonSocial, JsonData)
    VALUES (@IdBue, @RFC, @RazonSocial, @JsonData);
    
    SELECT SCOPE_IDENTITY() AS IdBuzon;
END
GO

IF OBJECT_ID('sp_Bue_RecibirVacante', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_RecibirVacante;
GO
CREATE PROCEDURE sp_Bue_RecibirVacante
    @IdBue INT,
    @Titulo NVARCHAR(250),
    @IdEmpresaSivilab INT,
    @JsonData NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO Bue_Vacantes_Pendientes (IdBue, Titulo, IdEmpresaSivilab, JsonData)
    VALUES (@IdBue, @Titulo, @IdEmpresaSivilab, @JsonData);
    
    SELECT SCOPE_IDENTITY() AS IdBuzon;
END
GO

IF OBJECT_ID('sp_Bue_RecibirSolicitante', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_RecibirSolicitante;
GO
CREATE PROCEDURE sp_Bue_RecibirSolicitante
    @IdBue INT,
    @CURP NVARCHAR(18),
    @NombreCompleto NVARCHAR(250),
    @JsonData NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO Bue_Solicitantes_Pendientes (IdBue, CURP, NombreCompleto, JsonData)
    VALUES (@IdBue, @CURP, @NombreCompleto, @JsonData);
    
    SELECT SCOPE_IDENTITY() AS IdBuzon;
END
GO
