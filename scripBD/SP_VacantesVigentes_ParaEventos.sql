USE [dbempleos]
GO

IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'SP_VacantesVigentes_ParaEventos')
BEGIN
    DROP PROCEDURE [dbo].[SP_VacantesVigentes_ParaEventos]
END
GO

CREATE PROCEDURE [dbo].[SP_VacantesVigentes_ParaEventos]
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        v.CveVacante,
        v.NoVacante,
        v.PuestoOfrecido,
        v.Fecha,
        v.Salario,
        v.NoPlazas,
        v.Estatus,
        v.Vigencia,
        v.CveEmpresa,
        e.Nombre AS EmpresaNombre
    FROM Vacantes v
    LEFT JOIN CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
    WHERE v.Estatus = 1 
      AND v.Vigencia >= CAST(GETDATE() AS DATE)
    ORDER BY v.Fecha DESC;
END
GO
