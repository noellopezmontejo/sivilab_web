-- sprint45_seguimiento_bandejas.sql
-- Stored Procedures para la Bandeja de Seguimiento (Buscadores y Ofertas)

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_Seguimiento_Buscadores]') AND type in (N'P', N'PC'))
BEGIN
    EXEC('CREATE PROCEDURE [dbo].[sp_Seguimiento_Buscadores] AS SELECT 1');
END
GO

ALTER PROCEDURE [dbo].[sp_Seguimiento_Buscadores]
    @SubTab VARCHAR(50) = 'POSTULADOS_PROCESO', -- 'CITADOS_SIN_POSTULACION', 'POSTULADOS_PROCESO', 'POSTULADOS_RECHAZADOS', 'POSTULADOS_COLOCADOS'
    @CveUnOperativa INT = NULL,
    @MesAtencion VARCHAR(10) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- La búsqueda se realiza únicamente cuando el usuario proporciona el mes de atención
    IF @MesAtencion IS NULL OR CHARINDEX('-', @MesAtencion) = 0
    BEGIN
        RETURN;
    END

    DECLARE @Year INT = CAST(SUBSTRING(@MesAtencion, 1, 4) AS INT);
    DECLARE @Month INT = CAST(SUBSTRING(@MesAtencion, 6, 2) AS INT);

    -- 1. CITADOS SIN POSTULACIÓN
    IF @SubTab = 'CITADOS_SIN_POSTULACION'
    BEGIN
        SELECT 
            s.CveSolicitante AS Id,
            ISNULL(s.Nombre, '') AS Nombre,
            ISNULL(s.Paterno, '') AS Paterno,
            ISNULL(s.Materno, '') AS Materno,
            ISNULL(s.Folio, '') AS Folio,
            ISNULL(s.Curp, '') AS Curp,
            ISNULL(s.Telefono, '') AS Telefono,
            ISNULL(s.Email, '') AS Email,
            CONVERT(varchar, a.Fecha, 23) AS UltimaCitaFecha,
            ISNULL(a.Hora, '') AS UltimaCitaHora,
            CASE 
                WHEN a.CveEstatusCita = 1 THEN 'Pendiente'
                WHEN a.CveEstatusCita = 2 THEN 'Atendido'
                WHEN a.CveEstatusCita = 3 THEN 'Cancelado'
                ELSE 'Registrado'
            END AS UltimaCitaEstatus
        FROM Solicitante s
        INNER JOIN (
            SELECT CveSolicitante, MAX(Fecha) as MaxFecha
            FROM AtencionSolicitante
            WHERE CveSolicitante IS NOT NULL
            GROUP BY CveSolicitante
        ) max_cita ON s.CveSolicitante = max_cita.CveSolicitante
        INNER JOIN AtencionSolicitante a ON a.CveSolicitante = max_cita.CveSolicitante AND a.Fecha = max_cita.MaxFecha
        WHERE (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR a.CveUnOperativa = @CveUnOperativa)
          AND (@Year IS NULL OR (YEAR(a.Fecha) = @Year AND MONTH(a.Fecha) = @Month))
          AND NOT EXISTS (
              SELECT 1 FROM EnvioSeguimiento es
              WHERE es.CveSolicitante = s.CveSolicitante
          )
        ORDER BY a.Fecha DESC, s.CveSolicitante DESC;
    END

    -- 2. POSTULADOS EN PROCESO
    ELSE IF @SubTab = 'POSTULADOS_PROCESO'
    BEGIN
        SELECT 
            es.CveEnvio AS Id,
            s.CveSolicitante AS BuscadorId,
            ISNULL(s.Nombre, '') AS Nombre,
            ISNULL(s.Paterno, '') AS Paterno,
            ISNULL(s.Materno, '') AS Materno,
            ISNULL(s.Folio, '') AS Folio,
            ISNULL(s.Curp, '') AS Curp,
            ISNULL(s.Telefono, '') AS Telefono,
            ISNULL(s.Email, '') AS Email,
            v.CveVacante AS VacanteId,
            ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
            ISNULL(v.PuestoOfrecido, 'Puesto Confidencial') AS PuestoOfrecido,
            ISNULL(ce.Nombre, 'Empresa Registrada') AS EmpresaNombre,
            CONVERT(varchar, es.FechaEnvio, 23) AS FechaEnvio,
            ISNULL(es.Status, 1) AS Status,
            CASE 
                WHEN es.Status = 2 THEN 'Entrevista'
                ELSE 'En Proceso'
            END AS StatusDesc,
            ISNULL(es.Observacion, '') AS Observacion
        FROM EnvioSeguimiento es
        INNER JOIN Solicitante s ON es.CveSolicitante = s.CveSolicitante
        LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
        LEFT JOIN CatEmpresa ce ON v.CveEmpresa = ce.CveEmpresa
        WHERE (es.Status IN (1, 2) OR (es.Status IS NULL AND ISNULL(es.Colocado, 'N') != 'S' AND ISNULL(es.Rechazado, 'N') != 'S'))
          AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR v.CveUnOpertiva = @CveUnOperativa)
          AND (@Year IS NULL OR (YEAR(es.FechaEnvio) = @Year AND MONTH(es.FechaEnvio) = @Month))
        ORDER BY es.FechaEnvio DESC, es.CveEnvio DESC;
    END

    -- 3. POSTULADOS RECHAZADOS
    ELSE IF @SubTab = 'POSTULADOS_RECHAZADOS'
    BEGIN
        SELECT 
            es.CveEnvio AS Id,
            s.CveSolicitante AS BuscadorId,
            ISNULL(s.Nombre, '') AS Nombre,
            ISNULL(s.Paterno, '') AS Paterno,
            ISNULL(s.Materno, '') AS Materno,
            ISNULL(s.Folio, '') AS Folio,
            ISNULL(s.Curp, '') AS Curp,
            ISNULL(s.Telefono, '') AS Telefono,
            ISNULL(s.Email, '') AS Email,
            v.CveVacante AS VacanteId,
            ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
            ISNULL(v.PuestoOfrecido, 'Puesto Confidencial') AS PuestoOfrecido,
            ISNULL(ce.Nombre, 'Empresa Registrada') AS EmpresaNombre,
            CONVERT(varchar, es.FechaEnvio, 23) AS FechaEnvio,
            CONVERT(varchar, es.FechaRechazo, 23) AS FechaRechazo,
            3 AS Status,
            'Rechazado' AS StatusDesc,
            ISNULL(es.Observacion, 'No contratado por la empresa') AS Observacion
        FROM EnvioSeguimiento es
        INNER JOIN Solicitante s ON es.CveSolicitante = s.CveSolicitante
        LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
        LEFT JOIN CatEmpresa ce ON v.CveEmpresa = ce.CveEmpresa
        WHERE (es.Status = 3 OR es.Rechazado = 'S' OR es.FechaRechazo IS NOT NULL)
          AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR v.CveUnOpertiva = @CveUnOperativa)
          AND (@Year IS NULL OR (YEAR(ISNULL(es.FechaRechazo, es.FechaEnvio)) = @Year AND MONTH(ISNULL(es.FechaRechazo, es.FechaEnvio)) = @Month))
        ORDER BY ISNULL(es.FechaRechazo, es.FechaEnvio) DESC, es.CveEnvio DESC;
    END

    -- 4. POSTULADOS COLOCADOS
    ELSE IF @SubTab = 'POSTULADOS_COLOCADOS'
    BEGIN
        SELECT 
            es.CveEnvio AS Id,
            s.CveSolicitante AS BuscadorId,
            ISNULL(s.Nombre, '') AS Nombre,
            ISNULL(s.Paterno, '') AS Paterno,
            ISNULL(s.Materno, '') AS Materno,
            ISNULL(s.Folio, '') AS Folio,
            ISNULL(s.Curp, '') AS Curp,
            ISNULL(s.Telefono, '') AS Telefono,
            ISNULL(s.Email, '') AS Email,
            v.CveVacante AS VacanteId,
            ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
            ISNULL(v.PuestoOfrecido, 'Puesto Confidencial') AS PuestoOfrecido,
            ISNULL(ce.Nombre, 'Empresa Registrada') AS EmpresaNombre,
            ISNULL(v.Salario, 0) AS Salario,
            CONVERT(varchar, es.FechaEnvio, 23) AS FechaEnvio,
            CONVERT(varchar, es.FechaCol, 23) AS FechaCol,
            4 AS Status,
            'Colocado' AS StatusDesc,
            ISNULL(es.Observacion, 'Contratación exitosa') AS Observacion
        FROM EnvioSeguimiento es
        INNER JOIN Solicitante s ON es.CveSolicitante = s.CveSolicitante
        LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
        LEFT JOIN CatEmpresa ce ON v.CveEmpresa = ce.CveEmpresa
        WHERE (es.Status = 4 OR es.Colocado = 'S' OR es.FechaCol IS NOT NULL)
          AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR v.CveUnOpertiva = @CveUnOperativa)
          AND (@Year IS NULL OR (YEAR(ISNULL(es.FechaCol, es.FechaEnvio)) = @Year AND MONTH(ISNULL(es.FechaCol, es.FechaEnvio)) = @Month))
        ORDER BY ISNULL(es.FechaCol, es.FechaEnvio) DESC, es.CveEnvio DESC;
    END
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_Seguimiento_Ofertas]') AND type in (N'P', N'PC'))
BEGIN
    EXEC('CREATE PROCEDURE [dbo].[sp_Seguimiento_Ofertas] AS SELECT 1');
END
GO

ALTER PROCEDURE [dbo].[sp_Seguimiento_Ofertas]
    @SubTab VARCHAR(50) = 'CON_POSTULACIONES', -- 'CON_POSTULACIONES', 'SIN_POSTULACIONES', 'CADUCADAS_SIN_POSTULACIONES'
    @CveUnOperativa INT = NULL,
    @MesAtencion VARCHAR(10) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- La búsqueda se realiza únicamente cuando el usuario proporciona el mes de atención
    IF @MesAtencion IS NULL OR CHARINDEX('-', @MesAtencion) = 0
    BEGIN
        RETURN;
    END

    DECLARE @Year INT = CAST(SUBSTRING(@MesAtencion, 1, 4) AS INT);
    DECLARE @Month INT = CAST(SUBSTRING(@MesAtencion, 6, 2) AS INT);

    -- 1. OFERTAS CON POSTULACIONES (Vacantes activas con al menos una postulación)
    IF @SubTab = 'CON_POSTULACIONES'
    BEGIN
        SELECT 
            v.CveVacante AS Id,
            ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
            ISNULL(v.PuestoOfrecido, 'Puesto Confidencial') AS PuestoOfrecido,
            ISNULL(ce.Nombre, 'Empresa Registrada') AS EmpresaNombre,
            ce.CveEmpresa,
            ISNULL(cm.Nombre, 'Chiapas') AS MunicipioNombre,
            ISNULL(v.Salario, 0) AS Salario,
            ISNULL(v.NoPlazas, 1) AS NoPlazas,
            CONVERT(varchar, v.Fecha, 23) AS FechaRegistro,
            COUNT(es.CveEnvio) AS TotalPostulados,
            SUM(CASE WHEN es.Status IN (1, 2) OR (es.Status IS NULL AND ISNULL(es.Colocado, 'N') != 'S' AND ISNULL(es.Rechazado, 'N') != 'S') THEN 1 ELSE 0 END) AS PostuladosEnProceso,
            SUM(CASE WHEN es.Status = 4 OR es.Colocado = 'S' OR es.FechaCol IS NOT NULL THEN 1 ELSE 0 END) AS PostuladosColocados,
            SUM(CASE WHEN es.Status = 3 OR es.Rechazado = 'S' OR es.FechaRechazo IS NOT NULL THEN 1 ELSE 0 END) AS PostuladosRechazados
        FROM Vacantes v
        INNER JOIN EnvioSeguimiento es ON v.CveVacante = es.CveVacante
        LEFT JOIN CatEmpresa ce ON v.CveEmpresa = ce.CveEmpresa
        LEFT JOIN CatMunicipios cm ON v.CveMunicipio = cm.CveMunicipios
        WHERE v.Estatus = 1
          AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR v.CveUnOpertiva = @CveUnOperativa)
          AND (@Year IS NULL OR (YEAR(v.Fecha) = @Year AND MONTH(v.Fecha) = @Month))
        GROUP BY v.CveVacante, v.NoVacante, v.PuestoOfrecido, ce.Nombre, ce.CveEmpresa, cm.Nombre, v.Salario, v.NoPlazas, v.Fecha
        ORDER BY TotalPostulados DESC, v.CveVacante DESC;
    END

    -- 2. OFERTAS SIN POSTULACIONES (Vacantes activas sin ningún candidato postulado)
    ELSE IF @SubTab = 'SIN_POSTULACIONES'
    BEGIN
        SELECT 
            v.CveVacante AS Id,
            ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
            ISNULL(v.PuestoOfrecido, 'Puesto Confidencial') AS PuestoOfrecido,
            ISNULL(ce.Nombre, 'Empresa Registrada') AS EmpresaNombre,
            ce.CveEmpresa,
            ISNULL(cm.Nombre, 'Chiapas') AS MunicipioNombre,
            ISNULL(v.Salario, 0) AS Salario,
            ISNULL(v.NoPlazas, 1) AS NoPlazas,
            CONVERT(varchar, v.Fecha, 23) AS FechaRegistro,
            DATEDIFF(day, ISNULL(v.Fecha, GETDATE()), GETDATE()) AS DiasActiva
        FROM Vacantes v
        LEFT JOIN CatEmpresa ce ON v.CveEmpresa = ce.CveEmpresa
        LEFT JOIN CatMunicipios cm ON v.CveMunicipio = cm.CveMunicipios
        WHERE v.Estatus = 1
          AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR v.CveUnOpertiva = @CveUnOperativa)
          AND (@Year IS NULL OR (YEAR(v.Fecha) = @Year AND MONTH(v.Fecha) = @Month))
          AND NOT EXISTS (
              SELECT 1 FROM EnvioSeguimiento es
              WHERE es.CveVacante = v.CveVacante
          )
        ORDER BY v.Fecha DESC, v.CveVacante DESC;
    END

    -- 3. OFERTAS CADUCADAS SIN POSTULACIONES (Vacantes inactivas/cerradas sin candidatos)
    ELSE IF @SubTab = 'CADUCADAS_SIN_POSTULACIONES'
    BEGIN
        SELECT 
            v.CveVacante AS Id,
            ISNULL(v.NoVacante, CONCAT('VAC-', v.CveVacante)) AS NoVacante,
            ISNULL(v.PuestoOfrecido, 'Puesto Confidencial') AS PuestoOfrecido,
            ISNULL(ce.Nombre, 'Empresa Registrada') AS EmpresaNombre,
            ce.CveEmpresa,
            ISNULL(cm.Nombre, 'Chiapas') AS MunicipioNombre,
            ISNULL(v.Salario, 0) AS Salario,
            ISNULL(v.NoPlazas, 1) AS NoPlazas,
            CONVERT(varchar, v.Fecha, 23) AS FechaRegistro,
            CONVERT(varchar, v.FechaCancelacion, 23) AS FechaCancelacion,
            ISNULL(v.MotivoCancelacion, 'Vigencia concluida / Inactiva') AS MotivoCancelacion
        FROM Vacantes v
        LEFT JOIN CatEmpresa ce ON v.CveEmpresa = ce.CveEmpresa
        LEFT JOIN CatMunicipios cm ON v.CveMunicipio = cm.CveMunicipios
        WHERE (v.Estatus != 1 OR v.FechaCancelacion IS NOT NULL)
          AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR v.CveUnOpertiva = @CveUnOperativa)
          AND (@Year IS NULL OR (YEAR(ISNULL(v.FechaCancelacion, v.Fecha)) = @Year AND MONTH(ISNULL(v.FechaCancelacion, v.Fecha)) = @Month))
          AND NOT EXISTS (
              SELECT 1 FROM EnvioSeguimiento es
              WHERE es.CveVacante = v.CveVacante
          )
        ORDER BY ISNULL(v.FechaCancelacion, v.Fecha) DESC, v.CveVacante DESC;
    END
END
GO
