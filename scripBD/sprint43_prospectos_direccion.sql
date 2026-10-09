USE dbempleos;
GO

-- 1. Agregar columnas de dirección a la tabla CallCenter_Prospectos
IF NOT EXISTS (SELECT * FROM sys.columns WHERE Name = N'CP' AND Object_ID = Object_ID(N'CallCenter_Prospectos'))
BEGIN
    ALTER TABLE [dbo].[CallCenter_Prospectos] ADD
        [CP] [varchar](10) NULL,
        [Estado] [varchar](100) NULL,
        [Municipio] [varchar](100) NULL,
        [Colonia] [varchar](150) NULL,
        [Pais] [varchar](100) NULL;
END
GO

-- 2. Modificar el SP sp_InsertarProspecto para aceptar los nuevos campos
IF OBJECT_ID('dbo.sp_InsertarProspecto', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_InsertarProspecto] AS SELECT 1');
GO

ALTER PROCEDURE [dbo].[sp_InsertarProspecto]
	@Nombre varchar(100),
	@Apellidos varchar(150) = NULL,
	@Telefono varchar(20) = NULL,
	@Correo varchar(150) = NULL,
	@IdOrigenProspecto int = NULL,
	@IdConsejeroAsignado int = NULL,
	@NotasOrigen varchar(max) = NULL,
    @CP varchar(10) = NULL,
    @Estado varchar(100) = NULL,
    @Municipio varchar(100) = NULL,
    @Colonia varchar(150) = NULL,
    @Pais varchar(100) = NULL
AS
BEGIN
	SET NOCOUNT ON;
	
	INSERT INTO CallCenter_Prospectos 
		(Nombre, Apellidos, Telefono, Correo, IdOrigenProspecto, IdConsejeroAsignado, NotasOrigen, CP, Estado, Municipio, Colonia, Pais)
	VALUES 
		(@Nombre, @Apellidos, @Telefono, @Correo, @IdOrigenProspecto, @IdConsejeroAsignado, @NotasOrigen, @CP, @Estado, @Municipio, @Colonia, @Pais);

	SELECT SCOPE_IDENTITY() AS IdProspecto;
END
GO

-- 3. Modificar sp_Memorandum_ObtenerDetalleCompleto para incluir el Municipio
IF OBJECT_ID('dbo.sp_Memorandum_ObtenerDetalleCompleto', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Memorandum_ObtenerDetalleCompleto] AS SELECT 1');
GO

ALTER PROCEDURE [dbo].[sp_Memorandum_ObtenerDetalleCompleto]
    @IdMemorandum INT
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Info del Memorándum (igual que antes)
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

    -- 2. Info de los Elementos (Prospectos / Candidatos) vinculados con Municipio
    SELECT 
        me.IdMemorandumElemento,
        me.IdPersona,
        me.TipoElemento,
        me.HistorialSeguimiento,
        me.FechaVinculacion,
        CASE 
            WHEN me.TipoElemento = 'prospecto' THEN (SELECT TOP 1 Municipio FROM CallCenter_Prospectos WHERE IdProspecto = me.IdPersona)
            WHEN me.TipoElemento = 'candidato' THEN (SELECT TOP 1 MUNICIPIO FROM Solicitante WHERE Id_Sol = me.IdPersona OR CveSolicitante = me.IdPersona)
            ELSE ''
        END AS Municipio
    FROM [dbo].[MemorandumElementos] me
    WHERE me.IdMemorandum = @IdMemorandum;
END
GO
