USE dbempleos;
GO

-- =======================================================================================================
-- Sprint 73: Reapertura / Reactivación de Memorándums Cerrados (Atención Ciudadana)
-- =======================================================================================================

IF OBJECT_ID('dbo.sp_Memorandum_Reaperturar', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Memorandum_Reaperturar] AS SELECT 1');
GO

ALTER PROCEDURE [dbo].[sp_Memorandum_Reaperturar]
    @IdMemorandum INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[MemorandumAtencion]
    SET
        Estado = 'Aperturado',
        FechaModificacion = GETDATE()
    WHERE
        IdMemorandum = @IdMemorandum
        AND Estado = 'Cerrado';

    SELECT @@ROWCOUNT AS AffectedRows;
END
GO
