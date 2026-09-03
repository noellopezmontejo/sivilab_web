-- Script para inicializar las claves de configuración de PDF para Reportes
-- Ejecutar en la base de datos de SIVILAB (dbempleos)

IF NOT EXISTS (SELECT 1 FROM [dbo].[ConfiguracionSistema] WHERE [Clave] = 'PDF_SECRETARIA')
BEGIN
    INSERT INTO [dbo].[ConfiguracionSistema] ([Clave], [Valor])
    VALUES ('PDF_SECRETARIA', 'SECRETARÍA DE ECONOMÍA Y DEL TRABAJO');
END

IF NOT EXISTS (SELECT 1 FROM [dbo].[ConfiguracionSistema] WHERE [Clave] = 'PDF_DEPENDENCIA')
BEGIN
    INSERT INTO [dbo].[ConfiguracionSistema] ([Clave], [Valor])
    VALUES ('PDF_DEPENDENCIA', 'SERVICIO NACIONAL DE EMPLEO CHIAPAS');
END

IF NOT EXISTS (SELECT 1 FROM [dbo].[ConfiguracionSistema] WHERE [Clave] = 'PDF_DIRECCION')
BEGIN
    INSERT INTO [dbo].[ConfiguracionSistema] ([Clave], [Valor])
    VALUES ('PDF_DIRECCION', 'DIRECCIÓN GENERAL');
END

GO
