USE [dbempleos]
GO

-- 1. Agregar columna Vigente a Eventos
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Eventos]') AND name = 'Vigente')
BEGIN
    ALTER TABLE [dbo].[Eventos] ADD Vigente BIT NOT NULL DEFAULT 1;
END
GO

-- 2. Crear SP para el Expediente del Buscador
IF OBJECT_ID('sp_Buscador_Expediente', 'P') IS NOT NULL DROP PROCEDURE sp_Buscador_Expediente;
GO
CREATE PROCEDURE sp_Buscador_Expediente
    @CveSolicitante INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Usaremos una tabla temporal o CTE para unificar:
    -- 1. Citas (AtencionSolicitante) cruzado con observaciones (SolicitantesObservacion)
    -- 2. Postulaciones y Colocaciones (EnvioSeguimiento)

    SELECT 
        'CITA' AS Tipo,
        a.Fecha AS Fecha,
        ISNULL(o.Observacion, 'Cita registrada sin observaciones') AS Descripcion,
        ISNULL(c.Descripcion, 'Registrada') AS Estatus,
        NULL AS FechaEnvio,
        NULL AS FechaColocacion,
        NULL AS FechaRechazo,
        NULL AS PuestoOfrecido,
        CAST(NULL AS DECIMAL(18,2)) AS Sueldo,
        NULL AS EmpresaNombre,
        NULL AS EmpresaRFC
    FROM AtencionSolicitante a
    LEFT JOIN SolicitanteObservacion o ON a.CveAtencion = o.CveAtencion
    LEFT JOIN CatEstatusCita c ON a.CveEstatusCita = c.CveEstatusCita
    WHERE a.CveSolicitante = @CveSolicitante

    UNION ALL

    SELECT 
        CASE WHEN es.Status = 4 THEN 'COLOCACION' ELSE 'POSTULACION' END AS Tipo,
        es.FechaEnvio AS Fecha,
        'Oferta: ' + ISNULL(v.PuestoOfrecido, 'Desconocida') AS Descripcion,
        CASE es.Status 
            WHEN 1 THEN 'Enviado' 
            WHEN 2 THEN 'En Proceso' 
            WHEN 3 THEN 'Rechazado' 
            WHEN 4 THEN 'Colocado' 
            ELSE 'Otro' 
        END AS Estatus,
        es.FechaEnvio AS FechaEnvio,
        es.FechaCol AS FechaColocacion,
        es.FechaRechazo AS FechaRechazo,
        v.PuestoOfrecido AS PuestoOfrecido,
        v.Salario AS Sueldo,
        e.Nombre AS EmpresaNombre,
        e.RFC AS EmpresaRFC
    FROM EnvioSeguimiento es
    LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
    WHERE es.CveSolicitante = @CveSolicitante

    ORDER BY Fecha DESC;
END
GO
