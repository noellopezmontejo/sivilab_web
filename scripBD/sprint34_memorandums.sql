USE [dbempleos]
GO

-- ======================================================
-- 1. Tablas
-- ======================================================

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Memorandums]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Memorandums](
        [Id] [int] IDENTITY(1,1) NOT NULL,
        [Folio] [varchar](100) NOT NULL,
        [FechaRecepcion] [datetime] NOT NULL,
        [Remitente] [varchar](200) NOT NULL,
        [Asunto] [varchar](500) NOT NULL,
        [Estatus] [int] NOT NULL DEFAULT 1, -- 1: Activo, 2: Concluido
        [CreatedAt] [datetime] NOT NULL DEFAULT GETDATE(),
        [CreatedBy] [int] NOT NULL,
        CONSTRAINT [PK_Memorandums] PRIMARY KEY CLUSTERED ([Id] ASC)
    )
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[AtencionCiudadanaCallCenter]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[AtencionCiudadanaCallCenter](
        [Id] [int] IDENTITY(1,1) NOT NULL,
        [MemorandumId] [int] NOT NULL,
        [Nombre] [varchar](200) NOT NULL,
        [Telefono] [varchar](50) NULL,
        [Contesto] [bit] NOT NULL DEFAULT 0,
        [Interesado] [bit] NOT NULL DEFAULT 0,
        [CitaAgendada] [bit] NOT NULL DEFAULT 0,
        [CveAtencionCita] [int] NULL, -- Relación con AtencionesSolicitante
        [CveSolicitante] [int] NULL, -- Relación con Solicitantes inscritos
        [Observaciones] [varchar](max) NULL,
        [CreatedAt] [datetime] NOT NULL DEFAULT GETDATE(),
        [CreatedBy] [int] NOT NULL,
        CONSTRAINT [PK_AtencionCiudadanaCallCenter] PRIMARY KEY CLUSTERED ([Id] ASC)
    )
    
    ALTER TABLE [dbo].[AtencionCiudadanaCallCenter]  WITH CHECK ADD  CONSTRAINT [FK_AtencionCiudadana_Memorandum] FOREIGN KEY([MemorandumId])
    REFERENCES [dbo].[Memorandums] ([Id])
    
    ALTER TABLE [dbo].[AtencionCiudadanaCallCenter] CHECK CONSTRAINT [FK_AtencionCiudadana_Memorandum]
END
GO

IF COL_LENGTH('dbo.AtencionCiudadanaCallCenter', 'CveAtencionCita') IS NULL
BEGIN
    ALTER TABLE [dbo].[AtencionCiudadanaCallCenter] ADD [CveAtencionCita] [int] NULL;
END
GO

IF COL_LENGTH('dbo.AtencionCiudadanaCallCenter', 'CveSolicitante') IS NULL
BEGIN
    ALTER TABLE [dbo].[AtencionCiudadanaCallCenter] ADD [CveSolicitante] [int] NULL;
END
GO

-- ======================================================
-- 2. Stored Procedures para Memorandums
-- ======================================================

IF OBJECT_ID('sp_GetMemorandums', 'P') IS NOT NULL DROP PROCEDURE sp_GetMemorandums
GO
CREATE OR ALTER PROCEDURE sp_GetMemorandums
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT 
        m.Id, m.Folio, m.FechaRecepcion, m.Remitente, m.Asunto, m.Estatus, m.CreatedAt, m.CreatedBy,
        (SELECT COUNT(*) FROM AtencionCiudadanaCallCenter a WHERE a.MemorandumId = m.Id) AS TotalRegistros,
        (SELECT COUNT(*) FROM AtencionCiudadanaCallCenter a WHERE a.MemorandumId = m.Id AND a.Contesto = 1) AS TotalContestaron,
        (SELECT COUNT(*) FROM AtencionCiudadanaCallCenter a WHERE a.MemorandumId = m.Id AND a.CitaAgendada = 1) AS TotalCitasAgendadas
    FROM 
        Memorandums m
    ORDER BY 
        m.CreatedAt DESC
END
GO

IF OBJECT_ID('sp_InsertMemorandum', 'P') IS NOT NULL DROP PROCEDURE sp_InsertMemorandum
GO
CREATE OR ALTER PROCEDURE sp_InsertMemorandum
    @Folio VARCHAR(100),
    @FechaRecepcion DATETIME,
    @Remitente VARCHAR(200),
    @Asunto VARCHAR(500),
    @CreatedBy INT,
    @NewId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO Memorandums (Folio, FechaRecepcion, Remitente, Asunto, Estatus, CreatedBy)
    VALUES (@Folio, @FechaRecepcion, @Remitente, @Asunto, 1, @CreatedBy)
    
    SET @NewId = SCOPE_IDENTITY();
END
GO

IF OBJECT_ID('sp_UpdateMemorandumStatus', 'P') IS NOT NULL DROP PROCEDURE sp_UpdateMemorandumStatus
GO
CREATE OR ALTER PROCEDURE sp_UpdateMemorandumStatus
    @Id INT,
    @Estatus INT
AS
BEGIN
    SET NOCOUNT ON;
    
    UPDATE Memorandums 
    SET Estatus = @Estatus 
    WHERE Id = @Id;
END
GO

-- ======================================================
-- 3. Stored Procedures para Atencion Ciudadana
-- ======================================================

IF OBJECT_ID('sp_GetAtencionCiudadanaByMemo', 'P') IS NOT NULL DROP PROCEDURE sp_GetAtencionCiudadanaByMemo
GO
CREATE OR ALTER PROCEDURE sp_GetAtencionCiudadanaByMemo
    @MemorandumId INT
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT 
        a.Id,
        a.MemorandumId,
        a.Nombre,
        a.Telefono,
        a.Contesto,
        a.Interesado,
        a.CitaAgendada,
        a.CveAtencionCita,
        a.CveSolicitante,
        s.Curp as CurpSolicitante,
        a.Observaciones,
        a.CreatedAt
    FROM AtencionCiudadanaCallCenter a
    LEFT JOIN Solicitante s ON a.CveSolicitante = s.CveSolicitante
    WHERE a.MemorandumId = @MemorandumId
    ORDER BY a.CreatedAt DESC
END
GO

IF OBJECT_ID('sp_InsertAtencionCiudadana', 'P') IS NOT NULL DROP PROCEDURE sp_InsertAtencionCiudadana
GO
CREATE OR ALTER PROCEDURE sp_InsertAtencionCiudadana
    @MemorandumId INT,
    @Nombre VARCHAR(200),
    @Telefono VARCHAR(50),
    @Contesto BIT,
    @Interesado BIT,
    @CitaAgendada BIT,
    @CveAtencionCita INT = NULL,
    @CveSolicitante INT = NULL,
    @Observaciones VARCHAR(MAX) = NULL,
    @CreatedBy INT,
    @NewId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO AtencionCiudadanaCallCenter (
        MemorandumId, Nombre, Telefono, Contesto, Interesado, 
        CitaAgendada, CveAtencionCita, CveSolicitante, Observaciones, CreatedBy
    )
    VALUES (
        @MemorandumId, @Nombre, @Telefono, @Contesto, @Interesado, 
        @CitaAgendada, @CveAtencionCita, @CveSolicitante, @Observaciones, @CreatedBy
    )
    
    SET @NewId = SCOPE_IDENTITY();
END
GO

IF OBJECT_ID('sp_UpdateAtencionCiudadana', 'P') IS NOT NULL DROP PROCEDURE sp_UpdateAtencionCiudadana
GO
CREATE OR ALTER PROCEDURE sp_UpdateAtencionCiudadana
    @Id INT,
    @Nombre VARCHAR(200),
    @Telefono VARCHAR(50),
    @Contesto BIT,
    @Interesado BIT,
    @CitaAgendada BIT,
    @CveAtencionCita INT = NULL,
    @CveSolicitante INT = NULL,
    @Observaciones VARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    UPDATE AtencionCiudadanaCallCenter
    SET Nombre = @Nombre,
        Telefono = @Telefono,
        Contesto = @Contesto,
        Interesado = @Interesado,
        CitaAgendada = @CitaAgendada,
        CveAtencionCita = ISNULL(@CveAtencionCita, CveAtencionCita),
        CveSolicitante = ISNULL(@CveSolicitante, CveSolicitante),
        Observaciones = @Observaciones
    WHERE Id = @Id;
END
GO
