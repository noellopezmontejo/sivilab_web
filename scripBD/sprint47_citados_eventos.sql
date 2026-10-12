-- sprint47_citados_eventos.sql
-- Actualización de sp_Seguimiento_Buscadores para incluir CITADOS_EVENTOS
-- y creación de sp_InactivarBuscadorSolicitud

CREATE OR ALTER PROCEDURE [dbo].[sp_Seguimiento_Buscadores]
    @SubTab VARCHAR(50) = 'POSTULADOS_PROCESO', -- 'CITADOS_SIN_POSTULACION', 'CITADOS_EVENTOS', 'POSTULADOS_PROCESO', 'POSTULADOS_RECHAZADOS', 'POSTULADOS_COLOCADOS'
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
            a.CveAtencion AS CveAtencion,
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

    -- 2. CITADOS PARA EVENTOS
    ELSE IF @SubTab = 'CITADOS_EVENTOS'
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
            a.CveAtencion AS CveAtencion,
            CONVERT(varchar, a.Fecha, 23) AS UltimaCitaFecha,
            ISNULL(a.Hora, '') AS UltimaCitaHora,
            CASE 
                WHEN a.CveEstatusCita = 1 THEN 'Pendiente'
                WHEN a.CveEstatusCita = 2 THEN 'Atendido'
                WHEN a.CveEstatusCita = 3 THEN 'Cancelado'
                ELSE 'Registrado'
            END AS UltimaCitaEstatus,
            ISNULL(a.CveEstatusCita, 1) AS CveEstatusCita,
            ISNULL(a.CveEvento, 0) AS CveEvento,
            ISNULL(ev.Descripcion, 'Evento Institucional') AS NombreEvento,
            -- Solicitud y Buscador Estatus
            sol_activa.CveSolicitud AS CveSolicitudActiva,
            ISNULL(sol_activa.Estatus, 0) AS SolicitudEstatus,
            ISNULL(s.Estatus, 'A') AS BuscadorEstatus,
            -- Observaciones y seguimiento
            ISNULL(obs.TotalObservaciones, 0) AS TotalObservaciones,
            ISNULL(obs.UltimaObservacion, '') AS UltimaObservacionTexto,
            ISNULL(CONVERT(varchar, obs.UltimaFecha, 23), '') AS UltimaObservacionFecha,
            -- Estatus de seguimiento para progreso visual
            CASE 
                WHEN ISNULL(s.Estatus, 'A') IN ('I', 'INACTIVO') OR sol_activa.Estatus IN (2, 4) THEN 'INACTIVO'
                WHEN ISNULL(obs.TotalObservaciones, 0) > 0 THEN 'EN_SEGUIMIENTO'
                WHEN a.CveEstatusCita = 2 THEN 'ATENDIDO'
                WHEN a.CveEstatusCita = 1 THEN 'PENDIENTE'
                ELSE 'REGISTRADO'
            END AS EstatusSeguimiento
        FROM Solicitante s
        INNER JOIN (
            SELECT CveSolicitante, MAX(CveAtencion) as MaxCveAtencion
            FROM AtencionSolicitante
            WHERE CveSolicitante IS NOT NULL
              AND (ChkEvento = 1 OR ISNULL(CveEvento, 0) > 0)
            GROUP BY CveSolicitante
        ) max_cita ON s.CveSolicitante = max_cita.CveSolicitante
        INNER JOIN AtencionSolicitante a ON a.CveAtencion = max_cita.MaxCveAtencion
        LEFT JOIN Eventos ev ON a.CveEvento = ev.CveEvento
        OUTER APPLY (
            SELECT TOP 1 CveSolicitud, Estatus
            FROM Solicitudes sol
            WHERE sol.CveSolicitante = s.CveSolicitante
            ORDER BY CASE WHEN sol.Estatus = 1 THEN 0 ELSE 1 END, sol.CveSolicitud DESC
        ) sol_activa
        OUTER APPLY (
            SELECT 
                COUNT(*) AS TotalObservaciones,
                MAX(so.Observacion) AS UltimaObservacion,
                MAX(so.Fecha) AS UltimaFecha
            FROM SolicitanteObservacion so
            WHERE so.CveAtencion = a.CveAtencion
        ) obs
        WHERE (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR a.CveUnOperativa = @CveUnOperativa)
          AND (@Year IS NULL OR (YEAR(a.Fecha) = @Year AND MONTH(a.Fecha) = @Month))
        ORDER BY a.Fecha DESC, a.CveAtencion DESC;
    END

    -- 3. POSTULADOS EN PROCESO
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

    -- 4. POSTULADOS RECHAZADOS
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

    -- 5. POSTULADOS COLOCADOS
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

-- Procedimiento Almacenado para Inactivar Buscador y/o Desactivar Solicitud
CREATE OR ALTER PROCEDURE [dbo].[sp_InactivarBuscadorSolicitud]
    @CveSolicitante INT,
    @DesactivarSolicitud BIT = 1,
    @InactivarBuscador BIT = 1,
    @Motivo VARCHAR(500) = NULL,
    @CveUser INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @ObservacionTexto VARCHAR(600) = ISNULL(@Motivo, 'Buscador/Solicitud inactivado desde seguimiento de eventos');
    DECLARE @UltimaAtencion INT = NULL;

    -- Obtener la última atención del solicitante si existe
    SELECT TOP 1 @UltimaAtencion = CveAtencion
    FROM AtencionSolicitante
    WHERE CveSolicitante = @CveSolicitante
    ORDER BY Fecha DESC, CveAtencion DESC;

    -- 1. Desactivar solicitudes activas
    IF @DesactivarSolicitud = 1
    BEGIN
        UPDATE Solicitudes
        SET Estatus = 2, -- Cerrada/Inactiva
            FechaCierre = GETDATE(),
            NotasCierre = @ObservacionTexto
        WHERE CveSolicitante = @CveSolicitante AND (Estatus = 1 OR Estatus IS NULL);
    END

    -- 2. Inactivar el buscador en tabla Solicitante
    IF @InactivarBuscador = 1
    BEGIN
        UPDATE Solicitante
        SET Estatus = 'I',
            StatusAlta = 'I'
        WHERE CveSolicitante = @CveSolicitante;
    END

    -- 3. Registrar en bitácora de observaciones
    IF @UltimaAtencion IS NOT NULL
    BEGIN
        INSERT INTO SolicitanteObservacion (CveAtencion, Fecha, CveUser, Observacion)
        VALUES (@UltimaAtencion, GETDATE(), @CveUser, @ObservacionTexto);
    END

    SELECT 
        1 AS Success,
        'Acción completada exitosamente.' AS Message,
        @CveSolicitante AS CveSolicitante;
END
GO
