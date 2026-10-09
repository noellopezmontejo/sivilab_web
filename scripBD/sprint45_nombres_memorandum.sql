-- Actualización de sp_Memorandum_ObtenerDetalleCompleto para incluir NombrePersona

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

    -- 2. Info de los Elementos (Prospectos / Candidatos) vinculados con Municipio y Nombre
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
        END AS Municipio,
        CASE 
            WHEN me.TipoElemento = 'prospecto' THEN (SELECT TOP 1 ISNULL(Nombre, '') + ' ' + ISNULL(Apellidos, '') FROM CallCenter_Prospectos WHERE IdProspecto = me.IdPersona)
            WHEN me.TipoElemento = 'candidato' THEN (SELECT TOP 1 ISNULL(Nombre, '') + ' ' + ISNULL(Paterno, '') + ' ' + ISNULL(Materno, '') FROM Solicitante WHERE Id_Sol = me.IdPersona OR CveSolicitante = me.IdPersona)
            ELSE ''
        END AS NombrePersona
    FROM [dbo].[MemorandumElementos] me
    WHERE me.IdMemorandum = @IdMemorandum;
END
GO
