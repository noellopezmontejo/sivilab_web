-- =============================================
-- Author:		Antigravity
-- Create date: 2026-10-04
-- Description:	Tablas y SPs para Prospectos de Call Center (Atención Ciudadana)
-- =============================================

USE dbempleos;
GO

-- 1. CATÁLOGOS (Estatus y Origen)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Cat_EstatusProspecto]') AND type in (N'U'))
BEGIN
	CREATE TABLE [dbo].[Cat_EstatusProspecto](
		[IdEstatusProspecto] [int] IDENTITY(1,1) NOT NULL,
		[Descripcion] [varchar](50) NOT NULL,
		[Activo] [bit] NOT NULL DEFAULT(1),
	 CONSTRAINT [PK_Cat_EstatusProspecto] PRIMARY KEY CLUSTERED ([IdEstatusProspecto] ASC)
	)
	
	INSERT INTO Cat_EstatusProspecto (Descripcion) VALUES 
	('Nuevo'),
	('Intento 1'),
	('Intento 2'),
	('Ilocalizable'),
	('No Interesado / Equivocado'),
	('Contactado - Volver a llamar'),
	('Convertido a Buscador');
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Cat_OrigenProspecto]') AND type in (N'U'))
BEGIN
	CREATE TABLE [dbo].[Cat_OrigenProspecto](
		[IdOrigenProspecto] [int] IDENTITY(1,1) NOT NULL,
		[Descripcion] [varchar](100) NOT NULL,
		[Activo] [bit] NOT NULL DEFAULT(1),
	 CONSTRAINT [PK_Cat_OrigenProspecto] PRIMARY KEY CLUSTERED ([IdOrigenProspecto] ASC)
	)

	INSERT INTO Cat_OrigenProspecto (Descripcion) VALUES 
	('Redes Sociales (Facebook/WhatsApp)'),
	('Feria de Empleo'),
	('Recomendación / Boca a boca'),
	('Atención Presencial (Rápida)'),
	('Otro');
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Cat_ResultadoInteraccion]') AND type in (N'U'))
BEGIN
	CREATE TABLE [dbo].[Cat_ResultadoInteraccion](
		[IdResultadoInteraccion] [int] IDENTITY(1,1) NOT NULL,
		[Descripcion] [varchar](100) NOT NULL,
	 CONSTRAINT [PK_Cat_ResultadoInteraccion] PRIMARY KEY CLUSTERED ([IdResultadoInteraccion] ASC)
	)

	INSERT INTO Cat_ResultadoInteraccion (Descripcion) VALUES 
	('No Contestó'),
	('Buzón de Voz'),
	('Número Equivocado / Fuera de Servicio'),
	('Contactado (Pide volver a llamar)'),
	('Contactado (No interesado)'),
	('Contactado (Acepta registro)');
END
GO


-- 2. TABLAS PRINCIPALES
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[CallCenter_Prospectos]') AND type in (N'U'))
BEGIN
	CREATE TABLE [dbo].[CallCenter_Prospectos](
		[IdProspecto] [int] IDENTITY(1,1) NOT NULL,
		[Nombre] [varchar](100) NOT NULL,
		[Apellidos] [varchar](150) NULL,
		[Telefono] [varchar](20) NULL,
		[Correo] [varchar](150) NULL,
		[IdOrigenProspecto] [int] NULL,
		[IdEstatusProspecto] [int] NOT NULL DEFAULT(1), -- 1: Nuevo
		[IdConsejeroAsignado] [int] NULL,
		[NotasOrigen] [varchar](max) NULL,
		[FechaRegistro] [datetime] NOT NULL DEFAULT(GETDATE()),
		[IdBuscadorConvertido] [int] NULL, -- Se llena si se convierte en Buscador real
	 CONSTRAINT [PK_CallCenter_Prospectos] PRIMARY KEY CLUSTERED ([IdProspecto] ASC)
	)
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[CallCenter_Interacciones]') AND type in (N'U'))
BEGIN
	CREATE TABLE [dbo].[CallCenter_Interacciones](
		[IdInteraccion] [int] IDENTITY(1,1) NOT NULL,
		[IdProspecto] [int] NOT NULL,
		[IdConsejero] [int] NOT NULL,
		[IdResultadoInteraccion] [int] NOT NULL,
		[Observaciones] [varchar](max) NULL,
		[FechaHora] [datetime] NOT NULL DEFAULT(GETDATE()),
	 CONSTRAINT [PK_CallCenter_Interacciones] PRIMARY KEY CLUSTERED ([IdInteraccion] ASC),
	 CONSTRAINT [FK_Interaccion_Prospecto] FOREIGN KEY([IdProspecto]) REFERENCES [dbo].[CallCenter_Prospectos] ([IdProspecto])
	)
END
GO


-- 3. STORED PROCEDURES

-- =============================================
-- Author:      Antigravity
-- Create date: 2026-10-04
-- Description: Registra un nuevo prospecto de Atencion Ciudadana
-- =============================================
CREATE OR ALTER PROCEDURE [dbo].[sp_InsertarProspecto]
	@Nombre varchar(100),
	@Apellidos varchar(150) = NULL,
	@Telefono varchar(20) = NULL,
	@Correo varchar(150) = NULL,
	@IdOrigenProspecto int = NULL,
	@IdConsejeroAsignado int = NULL,
	@NotasOrigen varchar(max) = NULL
AS
BEGIN
	SET NOCOUNT ON;
	
	INSERT INTO CallCenter_Prospectos 
		(Nombre, Apellidos, Telefono, Correo, IdOrigenProspecto, IdConsejeroAsignado, NotasOrigen)
	VALUES 
		(@Nombre, @Apellidos, @Telefono, @Correo, @IdOrigenProspecto, @IdConsejeroAsignado, @NotasOrigen);

	SELECT SCOPE_IDENTITY() AS IdProspecto;
END
GO


-- =============================================
-- Author:      Antigravity
-- Create date: 2026-10-04
-- Description: Obtiene prospectos para la bandeja del Call Center
-- =============================================
CREATE OR ALTER PROCEDURE [dbo].[sp_ObtenerProspectos]
	@IdConsejeroAsignado int = NULL,
	@SoloActivos bit = 1 -- Si es 1, omite los convertidos, ilocalizables o no interesados
AS
BEGIN
	SET NOCOUNT ON;

	SELECT 
		p.IdProspecto,
		p.Nombre,
		p.Apellidos,
		p.Telefono,
		p.Correo,
		p.FechaRegistro,
		e.IdEstatusProspecto,
		e.Descripcion AS EstatusDescripcion,
		o.Descripcion AS OrigenDescripcion,
		p.NotasOrigen,
		(SELECT COUNT(*) FROM CallCenter_Interacciones i WHERE i.IdProspecto = p.IdProspecto) AS TotalIntentos,
		(SELECT TOP 1 FechaHora FROM CallCenter_Interacciones i WHERE i.IdProspecto = p.IdProspecto ORDER BY FechaHora DESC) AS UltimoIntento
	FROM CallCenter_Prospectos p
	INNER JOIN Cat_EstatusProspecto e ON p.IdEstatusProspecto = e.IdEstatusProspecto
	LEFT JOIN Cat_OrigenProspecto o ON p.IdOrigenProspecto = o.IdOrigenProspecto
	WHERE (@IdConsejeroAsignado IS NULL OR p.IdConsejeroAsignado = @IdConsejeroAsignado)
	  AND (
			@SoloActivos = 0 
			OR (@SoloActivos = 1 AND p.IdEstatusProspecto IN (1, 2, 3, 6)) -- 1: Nuevo, 2: Intento 1, 3: Intento 2, 6: Volver a llamar
	  )
	ORDER BY p.FechaRegistro DESC;
END
GO


-- =============================================
-- Author:      Antigravity
-- Create date: 2026-10-04
-- Description: Registra una interacción (intento de llamada) y actualiza estatus
-- =============================================
CREATE OR ALTER PROCEDURE [dbo].[sp_RegistrarInteraccionProspecto]
	@IdProspecto int,
	@IdConsejero int,
	@IdResultadoInteraccion int,
	@Observaciones varchar(max) = NULL
AS
BEGIN
	SET NOCOUNT ON;
	
	-- Registrar Interacción
	INSERT INTO CallCenter_Interacciones (IdProspecto, IdConsejero, IdResultadoInteraccion, Observaciones)
	VALUES (@IdProspecto, @IdConsejero, @IdResultadoInteraccion, @Observaciones);

	-- Lógica de Auto-Actualización de Estatus
	DECLARE @TotalIntentos int;
	SELECT @TotalIntentos = COUNT(*) FROM CallCenter_Interacciones WHERE IdProspecto = @IdProspecto;

	DECLARE @NuevoEstatus int = 1;

	IF @IdResultadoInteraccion IN (1, 2) -- No contestó, Buzón
	BEGIN
		IF @TotalIntentos = 1 SET @NuevoEstatus = 2; -- Intento 1
		ELSE IF @TotalIntentos = 2 SET @NuevoEstatus = 3; -- Intento 2
		ELSE SET @NuevoEstatus = 4; -- Ilocalizable (3 o más)
	END
	ELSE IF @IdResultadoInteraccion = 3 -- Equivocado
	BEGIN
		SET @NuevoEstatus = 5; -- Equivocado / No interesado
	END
	ELSE IF @IdResultadoInteraccion = 4 -- Volver a llamar
	BEGIN
		SET @NuevoEstatus = 6; 
	END
	ELSE IF @IdResultadoInteraccion = 5 -- No interesado
	BEGIN
		SET @NuevoEstatus = 5; 
	END
	ELSE IF @IdResultadoInteraccion = 6 -- Acepta registro (Convertido)
	BEGIN
		SET @NuevoEstatus = 7; 
	END

	UPDATE CallCenter_Prospectos 
	SET IdEstatusProspecto = @NuevoEstatus
	WHERE IdProspecto = @IdProspecto;
	
	SELECT @NuevoEstatus AS NuevoEstatusId;
END
GO

-- =============================================
-- Author:      Antigravity
-- Create date: 2026-10-04
-- Description: Vincula un prospecto a un ID de Buscador y lo marca como convertido
-- =============================================
CREATE OR ALTER PROCEDURE [dbo].[sp_ConvertirProspectoABuscador]
	@IdProspecto int,
	@IdBuscadorConvertido int
AS
BEGIN
	SET NOCOUNT ON;
	
	UPDATE CallCenter_Prospectos 
	SET IdEstatusProspecto = 7, -- Convertido a Buscador
		IdBuscadorConvertido = @IdBuscadorConvertido
	WHERE IdProspecto = @IdProspecto;
END
GO
