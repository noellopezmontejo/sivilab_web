-- ==============================================================================
-- Sprint 73: Tipo de Certificación para Empresas (BUET o Bolsa Interna)
-- ==============================================================================
USE [dbempleos];
GO

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'dbo'
      AND TABLE_NAME = 'CatEmpresa'
      AND COLUMN_NAME = 'CertificacionTipo'
)
BEGIN
    ALTER TABLE [dbo].[CatEmpresa] ADD [CertificacionTipo] VARCHAR(30) NULL;
END
GO

-- Sincronizar empresas ya certificadas en BUET
UPDATE [dbo].[CatEmpresa]
SET [CertificacionTipo] = 'BUET'
WHERE [PublicarBUE] = 1
  AND ([CertificacionTipo] IS NULL OR [CertificacionTipo] = '');
GO
