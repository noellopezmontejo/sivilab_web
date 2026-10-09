USE dbempleos;
GO

-- =============================================
-- Author:      Antigravity
-- Create date: 2026-10-06
-- Description: CRUD para Cat_Funcionarios
-- =============================================

-- 1. LISTAR FUNCIONARIOS
IF OBJECT_ID('dbo.sp_Funcionarios_Listar', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Funcionarios_Listar] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Funcionarios_Listar]
    @IncluirInactivos BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        IdFuncionario,
        NombreCompleto,
        Puesto,
        Area,
        Activo
    FROM [dbo].[Cat_Funcionarios]
    WHERE (@IncluirInactivos = 1 OR Activo = 1)
    ORDER BY NombreCompleto ASC;
END
GO

-- 2. CREAR FUNCIONARIO
IF OBJECT_ID('dbo.sp_Funcionarios_Crear', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Funcionarios_Crear] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Funcionarios_Crear]
    @NombreCompleto NVARCHAR(250),
    @Puesto NVARCHAR(150),
    @Area NVARCHAR(150),
    @Activo BIT = 1
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO [dbo].[Cat_Funcionarios] (NombreCompleto, Puesto, Area, Activo)
    VALUES (@NombreCompleto, @Puesto, @Area, @Activo);

    SELECT SCOPE_IDENTITY() AS IdFuncionario;
END
GO

-- 3. ACTUALIZAR FUNCIONARIO
IF OBJECT_ID('dbo.sp_Funcionarios_Actualizar', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Funcionarios_Actualizar] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Funcionarios_Actualizar]
    @IdFuncionario INT,
    @NombreCompleto NVARCHAR(250),
    @Puesto NVARCHAR(150),
    @Area NVARCHAR(150),
    @Activo BIT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[Cat_Funcionarios]
    SET 
        NombreCompleto = @NombreCompleto,
        Puesto = @Puesto,
        Area = @Area,
        Activo = @Activo
    WHERE IdFuncionario = @IdFuncionario;
END
GO

-- 4. ELIMINAR/ALTERNAR ESTADO FUNCIONARIO
IF OBJECT_ID('dbo.sp_Funcionarios_AlternarEstado', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Funcionarios_AlternarEstado] AS SELECT 1');
GO
ALTER PROCEDURE [dbo].[sp_Funcionarios_AlternarEstado]
    @IdFuncionario INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[Cat_Funcionarios]
    SET Activo = CASE WHEN Activo = 1 THEN 0 ELSE 1 END
    WHERE IdFuncionario = @IdFuncionario;
END
GO
