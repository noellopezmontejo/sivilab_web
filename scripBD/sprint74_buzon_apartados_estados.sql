USE dbempleos;
GO

-- =======================================================================================================
-- Sprint 74: Apartados de Estados del Buzón SIVILAB (Con Error, En Reintentos, Recibidos con Éxito)
-- =======================================================================================================

IF OBJECT_ID('dbo.sp_Bue_Buzon_ObtenerResumenEstados', 'P') IS NULL
    EXEC('CREATE PROCEDURE [dbo].[sp_Bue_Buzon_ObtenerResumenEstados] AS SELECT 1');
GO

ALTER PROCEDURE [dbo].[sp_Bue_Buzon_ObtenerResumenEstados]
    @Top INT = 150
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Con Error / Detalle (BuetMicroservicioEnvios con Exitoso = 0 o Backups con error)
    IF OBJECT_ID('dbo.BuetMicroservicioEnvios', 'U') IS NOT NULL
    BEGIN
        SELECT TOP (@Top)
            CAST(Id AS BIGINT) AS Id,
            ISNULL(TipoEntidad, 'ENTIDAD') AS TipoEntidad,
            IdSivilab,
            ISNULL(NombreEntidad, '') AS Referencia,
            ISNULL(StatusCode, 0) AS StatusCode,
            ISNULL(Mensaje, ISNULL(DetalleError, 'Error de comunicación o validación')) AS ErrorDetalle,
            FechaEnvio AS Fecha,
            'MICROSERVICIO' AS Origen
        FROM dbo.BuetMicroservicioEnvios
        WHERE Exitoso = 0
        ORDER BY FechaEnvio DESC;
    END
    ELSE IF OBJECT_ID('dbo.Bue_Backups_Historial', 'U') IS NOT NULL
    BEGIN
        SELECT TOP (@Top)
            CAST(IdBackup AS BIGINT) AS Id,
            ISNULL(TipoEntidad, 'ENTIDAD') AS TipoEntidad,
            IdSivilab,
            ISNULL(Motivo, 'Error de sincronización') AS Referencia,
            0 AS StatusCode,
            ISNULL(DetalleTecnico, ISNULL(Motivo, 'Error registrado en respaldo')) AS ErrorDetalle,
            FechaRegistro AS Fecha,
            ISNULL(Direccion, 'SALIENTE') AS Origen
        FROM dbo.Bue_Backups_Historial
        WHERE EstatusSync IN ('Error', 'Fallido', 'PendienteReintento')
           OR Motivo LIKE '%Error%'
           OR Motivo LIKE '%Fallo%'
        ORDER BY FechaRegistro DESC;
    END
    ELSE
    BEGIN
        SELECT TOP 0
            CAST(0 AS BIGINT) AS Id,
            CAST('' AS NVARCHAR(50)) AS TipoEntidad,
            CAST(NULL AS INT) AS IdSivilab,
            CAST('' AS NVARCHAR(300)) AS Referencia,
            CAST(0 AS INT) AS StatusCode,
            CAST('' AS NVARCHAR(MAX)) AS ErrorDetalle,
            GETDATE() AS Fecha,
            CAST('' AS NVARCHAR(50)) AS Origen;
    END

    -- 2. En Reintentos (valida dinámicamente si existen columnas Reintentos/UltimoError/ProximoReintento)
    IF COL_LENGTH('dbo.Bue_Empresas_Pendientes', 'Reintentos') IS NOT NULL
    BEGIN
        DECLARE @sqlReintentos NVARCHAR(MAX) = N'
        SELECT TOP (@Top) *
        FROM (
            SELECT
                Id,
                ''EMPRESA'' AS TipoEntidad,
                IdBue,
                ISNULL(RazonSocial, ISNULL(RFC, ''Empresa sin referencia'')) AS Referencia,
                ISNULL(Estatus, ''Pendiente'') AS Estatus,
                ISNULL(Reintentos, 0) AS Reintentos,
                ISNULL(UltimoError, '''') AS UltimoError,
                ProximoReintento,
                FechaRecepcion AS Fecha,
                JsonData
            FROM dbo.Bue_Empresas_Pendientes
            WHERE ISNULL(Reintentos, 0) > 0 OR Estatus IN (''EnReintento'', ''Error'', ''Atorado'')

            UNION ALL

            SELECT
                Id,
                ''VACANTE'' AS TipoEntidad,
                IdBue,
                ISNULL(Titulo, ''Vacante sin título'') AS Referencia,
                ISNULL(Estatus, ''Pendiente'') AS Estatus,
                ISNULL(Reintentos, 0) AS Reintentos,
                ISNULL(UltimoError, '''') AS UltimoError,
                ProximoReintento,
                FechaRecepcion AS Fecha,
                JsonData
            FROM dbo.Bue_Vacantes_Pendientes
            WHERE ISNULL(Reintentos, 0) > 0 OR Estatus IN (''EnReintento'', ''Error'', ''Atorado'')

            UNION ALL

            SELECT
                Id,
                ''SOLICITANTE'' AS TipoEntidad,
                IdBue,
                ISNULL(NombreCompleto, ISNULL(CURP, ''Solicitante sin nombre'')) AS Referencia,
                ISNULL(Estatus, ''Pendiente'') AS Estatus,
                ISNULL(Reintentos, 0) AS Reintentos,
                ISNULL(UltimoError, '''') AS UltimoError,
                ProximoReintento,
                FechaRecepcion AS Fecha,
                JsonData
            FROM dbo.Bue_Solicitantes_Pendientes
            WHERE ISNULL(Reintentos, 0) > 0 OR Estatus IN (''EnReintento'', ''Error'', ''Atorado'')
        ) AS ReintentosUnion
        ORDER BY Fecha DESC;';

        EXEC sp_executesql @sqlReintentos, N'@Top INT', @Top = @Top;
    END
    ELSE
    BEGIN
        SELECT TOP (@Top) *
        FROM (
            SELECT
                Id,
                'EMPRESA' AS TipoEntidad,
                IdBue,
                ISNULL(RazonSocial, ISNULL(RFC, 'Empresa sin referencia')) AS Referencia,
                ISNULL(Estatus, 'Pendiente') AS Estatus,
                0 AS Reintentos,
                CAST('' AS NVARCHAR(MAX)) AS UltimoError,
                CAST(NULL AS DATETIME) AS ProximoReintento,
                FechaRecepcion AS Fecha,
                JsonData
            FROM dbo.Bue_Empresas_Pendientes
            WHERE Estatus IN ('EnReintento', 'Error', 'Atorado')

            UNION ALL

            SELECT
                Id,
                'VACANTE' AS TipoEntidad,
                IdBue,
                ISNULL(Titulo, 'Vacante sin título') AS Referencia,
                ISNULL(Estatus, 'Pendiente') AS Estatus,
                0 AS Reintentos,
                CAST('' AS NVARCHAR(MAX)) AS UltimoError,
                CAST(NULL AS DATETIME) AS ProximoReintento,
                FechaRecepcion AS Fecha,
                JsonData
            FROM dbo.Bue_Vacantes_Pendientes
            WHERE Estatus IN ('EnReintento', 'Error', 'Atorado')

            UNION ALL

            SELECT
                Id,
                'SOLICITANTE' AS TipoEntidad,
                IdBue,
                ISNULL(NombreCompleto, ISNULL(CURP, 'Solicitante sin nombre')) AS Referencia,
                ISNULL(Estatus, 'Pendiente') AS Estatus,
                0 AS Reintentos,
                CAST('' AS NVARCHAR(MAX)) AS UltimoError,
                CAST(NULL AS DATETIME) AS ProximoReintento,
                FechaRecepcion AS Fecha,
                JsonData
            FROM dbo.Bue_Solicitantes_Pendientes
            WHERE Estatus IN ('EnReintento', 'Error', 'Atorado')
        ) AS ReintentosUnion
        ORDER BY Fecha DESC;
    END

    -- 3. Recibidos con Éxito (Registros de BUET incorporados satisfactoriamente en SIVILAB)
    SELECT TOP (@Top) *
    FROM (
        SELECT
            Id,
            'EMPRESA' AS TipoEntidad,
            IdBue,
            ISNULL(RazonSocial, ISNULL(RFC, 'Empresa')) AS Referencia,
            Estatus,
            FechaRecepcion AS Fecha,
            JsonData
        FROM dbo.Bue_Empresas_Pendientes
        WHERE Estatus = 'Incorporado'

        UNION ALL

        SELECT
            Id,
            'VACANTE' AS TipoEntidad,
            IdBue,
            ISNULL(Titulo, 'Vacante') AS Referencia,
            Estatus,
            FechaRecepcion AS Fecha,
            JsonData
        FROM dbo.Bue_Vacantes_Pendientes
        WHERE Estatus = 'Incorporado'

        UNION ALL

        SELECT
            Id,
            'SOLICITANTE' AS TipoEntidad,
            IdBue,
            ISNULL(NombreCompleto, ISNULL(CURP, 'Solicitante')) AS Referencia,
            Estatus,
            FechaRecepcion AS Fecha,
            JsonData
        FROM dbo.Bue_Solicitantes_Pendientes
        WHERE Estatus = 'Incorporado'
    ) AS RecibidosUnion
    ORDER BY Fecha DESC;
END
GO
