USE [dbempleos]
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[EvaluacionesPsicometricas]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[EvaluacionesPsicometricas](
        [CveEvaluacionPsico] [int] IDENTITY(1,1) NOT NULL,
        [CveSolicitante] [int] NOT NULL,
        [TipoPrueba] [nvarchar](50) NOT NULL, -- 'TERMAN', 'ZIVAC', 'LIFO', 'VALPAR'
        [FechaAplicacion] [datetime] NULL,
        [PuntajesJson] [nvarchar](max) NULL,
        [Coeficiente] [nvarchar](50) NULL,
        [RangoResultado] [nvarchar](100) NULL,
        [InterpretacionProfesional] [nvarchar](max) NULL,
        [DocumentoUrl] [nvarchar](500) NULL,
        [DocumentoNombre] [nvarchar](255) NULL,
        [EvaluadorUser] [nvarchar](100) NULL,
        [FechaRegistro] [datetime] NULL DEFAULT GETDATE(),
        CONSTRAINT [PK_EvaluacionesPsicometricas] PRIMARY KEY CLUSTERED ([CveEvaluacionPsico] ASC)
    );
END
GO
