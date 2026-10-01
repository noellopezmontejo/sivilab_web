USE [dbempleos];
GO

IF OBJECT_ID('dbo.sp_GetConsejerosEmpleo', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetConsejerosEmpleo;
GO

CREATE PROCEDURE dbo.sp_GetConsejerosEmpleo
    @CveUnOperativa INT = NULL,
    @ForSupervisors BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    SELECT DISTINCT
        u.CveUser AS id,
        a.Nombre AS aNombre,
        a.Paterrno AS aPaterno,
        a.Materno AS aMaterno,
        u.Nombre AS uNombre,
        u.user_name AS uUserName,
        ISNULL(u.Email, '') AS email,
        u.Activo AS activo
    FROM Users u
    LEFT JOIN Acceso_Web a ON u.user_name = a.UserName
    INNER JOIN CatUnOperativa o ON u.CveUnOperativa = o.CveUnOperativa
    WHERE u.Activo = 1 
      AND (@CveUnOperativa IS NULL OR o.CveUnOperativa = @CveUnOperativa);
END
GO
