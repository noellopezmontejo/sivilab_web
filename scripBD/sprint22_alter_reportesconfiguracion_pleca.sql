-- Agregar columna PlecaPosicion a ReportesConfiguracion si no existe
IF NOT EXISTS (
    SELECT * FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'[dbo].[ReportesConfiguracion]') 
    AND name = 'PlecaPosicion'
)
BEGIN
    ALTER TABLE [dbo].[ReportesConfiguracion]
    ADD [PlecaPosicion] NVARCHAR(20) NOT NULL DEFAULT 'PIE';
END
GO
