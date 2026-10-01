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
    INNER JOIN Acceso_Web a ON u.user_name = a.UserName
    INNER JOIN CatUnOperativa o ON u.CveUnOperativa = o.CveUnOperativa
    WHERE u.Activo = 1
    AND (
        -- Si hay oficina seleccionada, trae todos los usuarios de esa oficina
        (@CveUnOperativa IS NOT NULL AND @CveUnOperativa > 0 AND u.CveUnOperativa = @CveUnOperativa)
        OR 
        -- Si no hay oficina, trae los consejeros de todo el estado
        (@CveUnOperativa IS NULL OR @CveUnOperativa = 0)
    )
    AND (
        (@ForSupervisors = 1 AND u.IdRol >= 1 AND u.IdRol <= 6)
        OR
        (@ForSupervisors = 0 AND (u.IdRol = 2 OR u.Rol = 'Consejero' OR a.Role LIKE 'Consejero%'))
    )
END
GO
