USE dbempleos;
GO

-- =======================================================================================================
-- Módulo de Atención Ciudadana
-- Script de creación de tablas y Stored Procedures (Apertura y Cierre de Memorándums)
-- =======================================================================================================

-- 1. Catálogo para Emisores y Destinatarios (Funcionarios / Personal)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Cat_Funcionarios]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Cat_Funcionarios](
        [IdFuncionario] [int] IDENTITY(1,1) NOT NULL,
        [NombreCompleto] [nvarchar](250) NOT NULL,
        [Puesto] [nvarchar](150) NULL,
        [Area] [nvarchar](150) NULL,
        [Activo] [bit] DEFAULT 1 NOT NULL,
        CONSTRAINT [PK_Cat_Funcionarios] PRIMARY KEY CLUSTERED ([IdFuncionario] ASC)
    );
END
GO

-- 2. Tabla Principal del Memorándum de Atención
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[MemorandumAtencion]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[MemorandumAtencion](
        [IdMemorandum] [int] IDENTITY(1,1) NOT NULL,
        [Estado] [nvarchar](20) DEFAULT 'Aperturado' NOT NULL, -- 'Aperturado', 'Cerrado'
        [DescripcionBreve] [nvarchar](500) NOT NULL,
        [NumeroPersonasSeguimiento] [int] NOT NULL,
        
        -- Datos de Apertura
        [NumeroMemorandumApertura] [nvarchar](50) NOT NULL,
        [FechaApertura] [datetime] NOT NULL,
        [IdEmisorApertura] [int] NOT NULL,
        [EmisorAperturaPuesto] [nvarchar](150) NOT NULL,
        [EmisorAperturaArea] [nvarchar](150) NOT NULL,
        
        -- Datos de Cierre
        [NumeroMemorandumCierre] [nvarchar](50) NULL,
        [FechaEmisionCierre] [datetime] NULL,
        [LugarEmision] [nvarchar](200) NULL,
        [IdEmisorCierre] [int] NULL,
        [EmisorCierrePuesto] [nvarchar](150) NULL,
        [EmisorCierreArea] [nvarchar](150) NULL,
        [IdDestinatario] [int] NULL,
        [CuerpoDocumento] [nvarchar](max) NULL,
        
        -- Auditoría
        [FechaCreacion] [datetime] DEFAULT GETDATE() NOT NULL,
        [FechaModificacion] [datetime] NULL,
        
        CONSTRAINT [PK_MemorandumAtencion] PRIMARY KEY CLUSTERED ([IdMemorandum] ASC),
        CONSTRAINT [FK_Memorandum_EmisorApertura] FOREIGN KEY([IdEmisorApertura]) REFERENCES [dbo].[Cat_Funcionarios] ([IdFuncionario]),
        CONSTRAINT [FK_Memorandum_EmisorCierre] FOREIGN KEY([IdEmisorCierre]) REFERENCES [dbo].[Cat_Funcionarios] ([IdFuncionario]),
        CONSTRAINT [FK_Memorandum_Destinatario] FOREIGN KEY([IdDestinatario]) REFERENCES [dbo].[Cat_Funcionarios] ([IdFuncionario])
    );
END
GO

-- 3. Tabla Pivote para vincular Prospectos / Candidatos al Memorándum
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[MemorandumElementos]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[MemorandumElementos](
        [IdMemorandumElemento] [int] IDENTITY(1,1) NOT NULL,
        [IdMemorandum] [int] NOT NULL,
        [IdPersona] [int] NOT NULL, -- ID que mapea al Prospecto o Candidato en su respectiva tabla
        [TipoElemento] [nvarchar](50) NOT NULL, -- Ej: 'Prospecto', 'Candidato'
        [HistorialSeguimiento] [nvarchar](max) NULL, -- JSON o Texto con notas de seguimiento
        [FechaVinculacion] [datetime] DEFAULT GETDATE() NOT NULL,
        
        CONSTRAINT [PK_MemorandumElementos] PRIMARY KEY CLUSTERED ([IdMemorandumElemento] ASC),
        CONSTRAINT [FK_MemorandumElementos_Memorandum] FOREIGN KEY([IdMemorandum]) REFERENCES [dbo].[MemorandumAtencion] ([IdMemorandum])
    );
END
GO


-- =======================================================================================================
-- STORED PROCEDURES
-- =======================================================================================================

-- SP: Aperturar Memorándum
IF OBJECT_ID('dbo.sp_Memorandum_CrearApertura', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Memorandum_CrearApertura] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Memorandum_CrearApertura]
    @NumeroMemorandumApertura NVARCHAR(50),
    @FechaApertura DATETIME,
    @DescripcionBreve NVARCHAR(500),
    @IdEmisorApertura INT,
    @EmisorAperturaPuesto NVARCHAR(150),
    @EmisorAperturaArea NVARCHAR(150),
    @NumeroPersonasSeguimiento INT,
    @IdMemorandumGenerado INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO [dbo].[MemorandumAtencion] 
        (NumeroMemorandumApertura, FechaApertura, DescripcionBreve, IdEmisorApertura, EmisorAperturaPuesto, EmisorAperturaArea, NumeroPersonasSeguimiento, Estado)
    VALUES 
        (@NumeroMemorandumApertura, @FechaApertura, @DescripcionBreve, @IdEmisorApertura, @EmisorAperturaPuesto, @EmisorAperturaArea, @NumeroPersonasSeguimiento, 'Aperturado');

    SET @IdMemorandumGenerado = SCOPE_IDENTITY();
END
GO

-- SP: Vincular Elementos (Prospectos o Candidatos) al Memorándum
IF OBJECT_ID('dbo.sp_Memorandum_VincularElemento', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Memorandum_VincularElemento] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Memorandum_VincularElemento]
    @IdMemorandum INT,
    @IdPersona INT,
    @TipoElemento NVARCHAR(50),
    @HistorialSeguimiento NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO [dbo].[MemorandumElementos] 
        (IdMemorandum, IdPersona, TipoElemento, HistorialSeguimiento)
    VALUES 
        (@IdMemorandum, @IdPersona, @TipoElemento, @HistorialSeguimiento);
END
GO

-- SP: Cerrar Memorándum
IF OBJECT_ID('dbo.sp_Memorandum_Cerrar', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Memorandum_Cerrar] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Memorandum_Cerrar]
    @IdMemorandum INT,
    @NumeroMemorandumCierre NVARCHAR(50),
    @FechaEmisionCierre DATETIME,
    @LugarEmision NVARCHAR(200),
    @IdEmisorCierre INT,
    @EmisorCierrePuesto NVARCHAR(150),
    @EmisorCierreArea NVARCHAR(150),
    @IdDestinatario INT,
    @CuerpoDocumento NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[MemorandumAtencion]
    SET 
        Estado = 'Cerrado',
        NumeroMemorandumCierre = @NumeroMemorandumCierre,
        FechaEmisionCierre = @FechaEmisionCierre,
        LugarEmision = @LugarEmision,
        IdEmisorCierre = @IdEmisorCierre,
        EmisorCierrePuesto = @EmisorCierrePuesto,
        EmisorCierreArea = @EmisorCierreArea,
        IdDestinatario = @IdDestinatario,
        CuerpoDocumento = @CuerpoDocumento,
        FechaModificacion = GETDATE()
    WHERE 
        IdMemorandum = @IdMemorandum AND Estado = 'Aperturado';
END
GO

-- SP: Obtener Listado de Memorándums (Dashboard)
IF OBJECT_ID('dbo.sp_Memorandum_ObtenerListado', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Memorandum_ObtenerListado] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Memorandum_ObtenerListado]
    @Estado NVARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        m.IdMemorandum,
        m.NumeroMemorandumApertura,
        m.NumeroMemorandumCierre,
        m.FechaApertura,
        m.DescripcionBreve,
        eA.NombreCompleto AS EmisorApertura,
        m.NumeroPersonasSeguimiento,
        m.Estado,
        m.FechaCreacion
    FROM [dbo].[MemorandumAtencion] m
    INNER JOIN [dbo].[Cat_Funcionarios] eA ON m.IdEmisorApertura = eA.IdFuncionario
    WHERE (@Estado IS NULL OR m.Estado = @Estado)
    ORDER BY m.FechaCreacion DESC;
END
GO

-- SP: Obtener Detalle Completo para Generación de PDF
IF OBJECT_ID('dbo.sp_Memorandum_ObtenerDetalleCompleto', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Memorandum_ObtenerDetalleCompleto] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Memorandum_ObtenerDetalleCompleto]
    @IdMemorandum INT
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Info del Memorándum
    SELECT 
        m.IdMemorandum,
        m.Estado,
        m.DescripcionBreve,
        m.NumeroPersonasSeguimiento,
        
        m.NumeroMemorandumApertura,
        m.FechaApertura,
        eA.NombreCompleto AS EmisorAperturaNombre,
        m.EmisorAperturaPuesto,
        m.EmisorAperturaArea,
        
        m.NumeroMemorandumCierre,
        m.FechaEmisionCierre,
        m.LugarEmision,
        eC.NombreCompleto AS EmisorCierreNombre,
        m.EmisorCierrePuesto,
        m.EmisorCierreArea,
        
        d.NombreCompleto AS DestinatarioNombre,
        d.Puesto AS DestinatarioPuesto,
        m.CuerpoDocumento
    FROM [dbo].[MemorandumAtencion] m
    LEFT JOIN [dbo].[Cat_Funcionarios] eA ON m.IdEmisorApertura = eA.IdFuncionario
    LEFT JOIN [dbo].[Cat_Funcionarios] eC ON m.IdEmisorCierre = eC.IdFuncionario
    LEFT JOIN [dbo].[Cat_Funcionarios] d ON m.IdDestinatario = d.IdFuncionario
    WHERE m.IdMemorandum = @IdMemorandum;

    -- 2. Info de los Elementos (Prospectos / Candidatos) vinculados
    SELECT 
        me.IdMemorandumElemento,
        me.IdPersona,
        me.TipoElemento,
        me.HistorialSeguimiento,
        me.FechaVinculacion
    FROM [dbo].[MemorandumElementos] me
    WHERE me.IdMemorandum = @IdMemorandum;
END
GO

-- SP: Obtener Catálogo de Funcionarios (Emisores/Destinatarios)
IF OBJECT_ID('dbo.sp_Catalogos_ObtenerFuncionarios', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Catalogos_ObtenerFuncionarios] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Catalogos_ObtenerFuncionarios]
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        IdFuncionario,
        NombreCompleto,
        Puesto,
        Area
    FROM [dbo].[Cat_Funcionarios]
    WHERE Activo = 1
    ORDER BY NombreCompleto ASC;
END
GO
