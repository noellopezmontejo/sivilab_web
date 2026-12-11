-- ==============================================================================
-- Sprint 74: Catálogo Completo de Licencias de Manejo en México (Locales y Federales)
-- ==============================================================================
USE [dbempleos];
GO

SET IDENTITY_INSERT [dbo].[CatLicenciaManejo] ON;

IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 1)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (1, 'Federal');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 2)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (2, 'Estatal');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 3)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (3, 'Ninguna');

-- Licencias Locales / Estatales
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 4)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (4, 'Automovilista (Particular / Tipo A)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 5)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (5, 'Motociclista (Tipo M / D)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 6)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (6, 'Chofer Particular');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 7)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (7, 'Chofer Servicio Público / Transporte (Tipo B)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 8)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (8, 'Chofer de Carga Local (Tipo C)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 9)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (9, 'Permiso Provisional (Menor de Edad)');

-- Licencias Federales (SICT - Autotransporte Federal)
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 10)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (10, 'Federal Tipo A (Pasajeros y Privado)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 11)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (11, 'Federal Tipo B (Carga General y Especializada)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 12)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (12, 'Federal Tipo C (2 o más Ejes, sin Mat. Pel.)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 13)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (13, 'Federal Tipo D (Turismo / Chofer-Guía)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 14)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (14, 'Federal Tipo E (Mat. Peligrosos / Doble Art.)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 15)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (15, 'Federal Tipo F (Puertos y Aeropuertos)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[CatLicenciaManejo] WHERE CveLicenciaManejo = 16)
    INSERT INTO [dbo].[CatLicenciaManejo] (CveLicenciaManejo, Descripcion) VALUES (16, 'Federal Internacional');

SET IDENTITY_INSERT [dbo].[CatLicenciaManejo] OFF;
GO
