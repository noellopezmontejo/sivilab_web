USE dbempleos;
GO

IF OBJECT_ID('dbo.sp_Bue_ObtenerLocalesPendientesSync', 'P') IS NULL
BEGIN
    EXEC('CREATE PROCEDURE dbo.sp_Bue_ObtenerLocalesPendientesSync AS BEGIN SET NOCOUNT ON; SELECT 1; END');
END
GO

ALTER PROCEDURE dbo.sp_Bue_ObtenerLocalesPendientesSync
AS
BEGIN
    SET NOCOUNT ON;

    -- Conjunto 1: Vacantes locales publicables
    SELECT TOP 50
        v.CveVacante AS IdSivilab,
        v.CveEmpresa AS IdEmpresaSivilab,
        v.PuestoOfrecido AS Titulo,
        v.Salario,
        v.NoPlazas,
        v.CveMunicipio,
        v.Fecha AS FechaRegistro
    FROM Vacante v
    WHERE v.PublicarBUE = 1 
      AND (v.Estatus = 1 OR v.Estatus IS NULL)
    ORDER BY v.CveVacante DESC;

    -- Conjunto 2: Solicitantes locales publicables
    SELECT TOP 50
        s.CveSolicitante AS IdSivilab,
        s.Curp,
        LTRIM(RTRIM(CONCAT(s.Nombre, ' ', ISNULL(s.ApellidoPaterno, ''), ' ', ISNULL(s.ApellidoMaterno, '')))) AS Nombre,
        s.Email,
        s.Telefono,
        s.FechaRegistro
    FROM Solicitante s
    WHERE s.PublicarBUE = 1
    ORDER BY s.CveSolicitante DESC;

    -- Conjunto 3: Empresas locales publicables
    SELECT TOP 50
        e.CveEmpresa AS IdSivilab,
        e.RFC,
        e.NombreComercial AS RazonSocial,
        e.Email,
        e.Telefono
    FROM CatEmpresa e
    WHERE e.PublicarBUE = 1
    ORDER BY e.CveEmpresa DESC;
END
GO
