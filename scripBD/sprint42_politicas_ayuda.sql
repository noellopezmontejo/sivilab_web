-- =========================================================================
-- SPRINT 42: Políticas y Condiciones (Texto Enriquecido) y Formulario Ayuda
-- =========================================================================

-- 1. Tabla para almacenar configuraciones globales de la página (Políticas, etc.)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ConfiguracionPortal')
BEGIN
    CREATE TABLE ConfiguracionPortal (
        IdConfiguracion INT IDENTITY(1,1) PRIMARY KEY,
        Clave VARCHAR(100) NOT NULL UNIQUE,
        ValorHTML NVARCHAR(MAX) NOT NULL,
        FechaActualizacion DATETIME DEFAULT GETDATE()
    );

    -- Insertar registro por defecto para Políticas y Condiciones
    INSERT INTO ConfiguracionPortal (Clave, ValorHTML)
    VALUES ('PoliticasCondiciones', '<h1>Políticas y Condiciones</h1><p>Texto por defecto de las políticas.</p>');
END
GO

-- Procedimiento para actualizar Políticas
IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_ActualizarPoliticas]') AND type in (N'P', N'PC'))
DROP PROCEDURE [dbo].[sp_ActualizarPoliticas]
GO
CREATE PROCEDURE [dbo].[sp_ActualizarPoliticas]
    @ValorHTML NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE ConfiguracionPortal 
    SET ValorHTML = @ValorHTML, FechaActualizacion = GETDATE()
    WHERE Clave = 'PoliticasCondiciones';
END
GO

-- Procedimiento para obtener Políticas
IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_ObtenerPoliticas]') AND type in (N'P', N'PC'))
DROP PROCEDURE [dbo].[sp_ObtenerPoliticas]
GO
CREATE PROCEDURE [dbo].[sp_ObtenerPoliticas]
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ValorHTML FROM ConfiguracionPortal WHERE Clave = 'PoliticasCondiciones';
END
GO

-- 2. Tabla para almacenar los mensajes del formulario "¿Necesitas Ayuda?"
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Contacto_Ayuda')
BEGIN
    CREATE TABLE Contacto_Ayuda (
        IdMensaje INT IDENTITY(1,1) PRIMARY KEY,
        Asunto VARCHAR(150) NOT NULL,
        NombreCompleto VARCHAR(250) NOT NULL,
        CorreoElectronico VARCHAR(250) NOT NULL,
        Mensaje NVARCHAR(MAX) NOT NULL,
        FechaRegistro DATETIME DEFAULT GETDATE(),
        Atendido BIT DEFAULT 0
    );
END
GO

-- Procedimiento para registrar un nuevo mensaje de ayuda
IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_RegistrarMensajeAyuda]') AND type in (N'P', N'PC'))
DROP PROCEDURE [dbo].[sp_RegistrarMensajeAyuda]
GO
CREATE PROCEDURE [dbo].[sp_RegistrarMensajeAyuda]
    @Asunto VARCHAR(150),
    @NombreCompleto VARCHAR(250),
    @CorreoElectronico VARCHAR(250),
    @Mensaje NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Contacto_Ayuda (Asunto, NombreCompleto, CorreoElectronico, Mensaje, FechaRegistro, Atendido)
    VALUES (@Asunto, @NombreCompleto, @CorreoElectronico, @Mensaje, GETDATE(), 0);
    
    SELECT SCOPE_IDENTITY() AS IdMensaje;
END
GO
