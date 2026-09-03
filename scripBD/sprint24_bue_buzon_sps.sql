USE [dbempleos]
GO

IF OBJECT_ID('sp_Bue_Buzon_ListarEmpresas', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ListarEmpresas;
GO
CREATE PROCEDURE sp_Bue_Buzon_ListarEmpresas
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        Id,
        IdBue,
        RFC,
        RazonSocial,
        JsonData,
        Estatus
    FROM Bue_Empresas_Pendientes
    WHERE Estatus = 'Pendiente'
    ORDER BY Id DESC;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ListarVacantes', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ListarVacantes;
GO
CREATE PROCEDURE sp_Bue_Buzon_ListarVacantes
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        Id,
        IdBue,
        Titulo,
        IdEmpresaSivilab,
        JsonData,
        Estatus
    FROM Bue_Vacantes_Pendientes
    WHERE Estatus = 'Pendiente'
    ORDER BY Id DESC;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ListarSolicitantes', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ListarSolicitantes;
GO
CREATE PROCEDURE sp_Bue_Buzon_ListarSolicitantes
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        Id,
        IdBue,
        CURP,
        NombreCompleto,
        JsonData,
        Estatus
    FROM Bue_Solicitantes_Pendientes
    WHERE Estatus = 'Pendiente'
    ORDER BY Id DESC;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ActualizarEstatusEmpresa', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ActualizarEstatusEmpresa;
GO
CREATE PROCEDURE sp_Bue_Buzon_ActualizarEstatusEmpresa
    @Id INT,
    @Estatus NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Bue_Empresas_Pendientes
    SET Estatus = @Estatus
    WHERE Id = @Id;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ActualizarEstatusVacante', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ActualizarEstatusVacante;
GO
CREATE PROCEDURE sp_Bue_Buzon_ActualizarEstatusVacante
    @Id INT,
    @Estatus NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Bue_Vacantes_Pendientes
    SET Estatus = @Estatus
    WHERE Id = @Id;
END
GO

IF OBJECT_ID('sp_Bue_Buzon_ActualizarEstatusSolicitante', 'P') IS NOT NULL DROP PROCEDURE sp_Bue_Buzon_ActualizarEstatusSolicitante;
GO
CREATE PROCEDURE sp_Bue_Buzon_ActualizarEstatusSolicitante
    @Id INT,
    @Estatus NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Bue_Solicitantes_Pendientes
    SET Estatus = @Estatus
    WHERE Id = @Id;
END
GO
