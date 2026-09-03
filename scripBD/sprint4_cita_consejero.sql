-- TABLA EXISTENTE ALTERADA v2
-- Adición de columna CveUserConsejero para asignación de citas a consejeros de empleo

IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'[dbo].[CitaSolicitante]') 
    AND name = N'CveUserConsejero'
)
BEGIN
    ALTER TABLE [dbo].[CitaSolicitante] ADD [CveUserConsejero] [int] NULL;
    
    ALTER TABLE [dbo].[CitaSolicitante] 
    ADD CONSTRAINT [FK_CitaSolicitante_Users] 
    FOREIGN KEY ([CveUserConsejero]) 
    REFERENCES [dbo].[Users]([CveUser]) 
    ON DELETE SET NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'[dbo].[CitaSolicitante]') 
    AND name = N'CveTipoCita'
)
BEGIN
    ALTER TABLE [dbo].[CitaSolicitante] ADD [CveTipoCita] [int] NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'[dbo].[CitaSolicitante]') 
    AND name = N'ChkEvento'
)
BEGIN
    ALTER TABLE [dbo].[CitaSolicitante] ADD [ChkEvento] [int] NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'[dbo].[CitaSolicitante]') 
    AND name = N'CveEvento'
)
BEGIN
    ALTER TABLE [dbo].[CitaSolicitante] ADD [CveEvento] [int] NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'[dbo].[CitaSolicitante]') 
    AND name = N'Observaciones'
)
BEGIN
    ALTER TABLE [dbo].[CitaSolicitante] ADD [Observaciones] [varchar](MAX) NULL;
END
GO

-- Adición de columna IdRol en la tabla Users para relación con tabla Roles
IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'[dbo].[Users]') 
    AND name = N'IdRol'
)
BEGIN
    ALTER TABLE [dbo].[Users] ADD [IdRol] [int] NULL;
    
    -- Establecer relación de Foreign Key
    ALTER TABLE [dbo].[Users] 
    ADD CONSTRAINT [FK_Users_Roles] 
    FOREIGN KEY ([IdRol]) 
    REFERENCES [dbo].[Roles]([Id]);
END
GO

-- Asignación de IdRol = 2 a los consejeros existentes
UPDATE [dbo].[Users] 
SET [IdRol] = 2 
WHERE [Rol] = 'Consejero' OR [Rol] = 'Consejeros';
GO

-- Agregar Rol de Operador Oficina
IF NOT EXISTS (SELECT 1 FROM [dbo].[Roles] WHERE [Nombre] = 'Operador Oficina')
BEGIN
    INSERT INTO [dbo].[Roles] ([Nombre]) VALUES ('Operador Oficina');
END
GO

