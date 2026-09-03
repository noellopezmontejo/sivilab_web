-- =====================================================================
-- SPRINT 5: RECALCULO SEMANAL DE KPIS Y CONFIGURACIÓN DEL AGENT JOB
-- =====================================================================

USE dbempleos;
GO

-- 1. Crear el procedimiento almacenado para el cálculo de KPIs semanal
IF OBJECT_ID('dbo.sp_RecalcularKPISemanal', 'P') IS NOT NULL
BEGIN
    DROP PROCEDURE dbo.sp_RecalcularKPISemanal;
END
GO

CREATE PROCEDURE dbo.sp_RecalcularKPISemanal
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @buscadores INT = 0;
    DECLARE @vacantes INT = 0;
    DECLARE @colocados INT = 0;
    DECLARE @atenciones INT = 0;
    DECLARE @tasa DECIMAL(5,2) = 0.0;

    -- Contar buscadores registrados en el portal
    SELECT @buscadores = COUNT(*) FROM dbo.Solicitante;

    -- Contar vacantes activas publicadas
    SELECT @vacantes = COUNT(*) FROM dbo.Vacantes WHERE Estatus = 1;

    -- Contar postulados contratados (colocados exitosamente)
    SELECT @colocados = COUNT(*) FROM dbo.EnvioSeguimiento WHERE Status = 4 OR Colocado = 'S';

    -- Contar atenciones completadas en consejería para el divisor de tasa
    SELECT @atenciones = COUNT(*) FROM dbo.AtencionSolicitante WHERE CveEstatusCita = 2;

    -- Calcular tasa de colocación en base a orientaciones
    IF @atenciones > 0
    BEGIN
        SET @tasa = CAST((@colocados * 100.0) / @atenciones AS DECIMAL(5,2));
    END

    -- Insertar registro histórico en la tabla de tableros
    INSERT INTO dbo.KPI_Dashboard (FechaCalculo, TotalBuscadores, TotalVacantes, TotalColocados, TasaColocacion)
    VALUES (GETDATE(), @buscadores, @vacantes, @colocados, @tasa);
END
GO

-- 2. Registrar el Job de SQL Server Agent en la base de datos msdb
USE msdb;
GO

IF EXISTS (SELECT job_id FROM msdb.dbo.sysjobs_view WHERE name = N'Sivilab_Weekly_KPI_Recalculation')
BEGIN
    EXEC msdb.dbo.sp_delete_job @job_name = N'Sivilab_Weekly_KPI_Recalculation', @delete_unused_schedule = 1;
END
GO

DECLARE @jobId BINARY(16);

EXEC msdb.dbo.sp_add_job 
    @job_name = N'Sivilab_Weekly_KPI_Recalculation', 
    @enabled = 1, 
    @description = N'Recalcula semanalmente las métricas y tasas de colocación de SIVILAB e inserta en la tabla KPI_Dashboard.', 
    @category_name = N'[Uncategorized (Local)]', 
    @owner_login_name = N'sa', 
    @job_id = @jobId OUTPUT;

-- Agregar paso del Job que ejecuta el procedimiento almacenado en dbempleos
EXEC msdb.dbo.sp_add_jobstep 
    @job_id = @jobId, 
    @step_name = N'Execute RecalcularKPISemanal', 
    @step_id = 1, 
    @cmdexec_success_code = 0, 
    @on_success_action = 1, 
    @on_fail_action = 2, 
    @retry_attempts = 0, 
    @retry_interval = 0, 
    @os_run_priority = 0, 
    @subsystem = N'TSQL', 
    @command = N'EXEC dbo.sp_RecalcularKPISemanal', 
    @database_name = N'dbempleos', 
    @flags = 0;

-- Vincular el Job al servidor local
EXEC msdb.dbo.sp_add_jobserver 
    @job_id = @jobId, 
    @server_name = N'(local)';

-- Programar ejecución semanal: Todos los domingos a las 11:00 PM (23:00:00)
EXEC msdb.dbo.sp_add_jobschedule 
    @job_id = @jobId, 
    @name = N'Weekly_Sunday_11PM', 
    @enabled = 1, 
    @freq_type = 8, -- Semanal
    @freq_interval = 1, -- Domingo
    @freq_subday_type = 1, 
    @freq_subday_interval = 0, 
    @freq_relative_interval = 0, 
    @freq_recurrence_factor = 1, 
    @active_start_date = 20260101, 
    @active_end_date = 99991231, 
    @active_start_time = 230000;
GO
