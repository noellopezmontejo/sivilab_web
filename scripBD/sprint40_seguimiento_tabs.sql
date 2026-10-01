-- sprint40_seguimiento_tabs.sql
CREATE OR ALTER PROCEDURE sp_Seguimiento_GetCitadosSinAtencion
    @CveUnOperativa INT = NULL,
    @MesAtencion VARCHAR(10) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @Year INT = NULL;
    DECLARE @Month INT = NULL;
    IF @MesAtencion IS NOT NULL AND CHARINDEX('-', @MesAtencion) > 0
    BEGIN
        SET @Year = CAST(SUBSTRING(@MesAtencion, 1, 4) AS INT);
        SET @Month = CAST(SUBSTRING(@MesAtencion, 6, 2) AS INT);
    END
    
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
        ISNULL(a.CveEstatusCita, 1) AS UltimaCitaEstatus
    FROM Solicitantes s
    INNER JOIN (
        SELECT CveSolicitante, MAX(Fecha) as MaxFecha
        FROM AtencionesSolicitante
        WHERE CveEstatusCita = 1 -- Pendientes
        GROUP BY CveSolicitante
    ) max_cita ON s.CveSolicitante = max_cita.CveSolicitante
    INNER JOIN AtencionesSolicitante a ON a.CveSolicitante = max_cita.CveSolicitante AND a.Fecha = max_cita.MaxFecha
    WHERE a.CveEstatusCita = 1
      AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR a.CveUnOperativa = @CveUnOperativa)
      AND (@Year IS NULL OR (YEAR(a.Fecha) = @Year AND MONTH(a.Fecha) = @Month))
END
GO

CREATE OR ALTER PROCEDURE sp_Seguimiento_GetMas1MesSinVinculacion
    @CveUnOperativa INT = NULL,
    @MesAtencion VARCHAR(10) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @Year INT = NULL;
    DECLARE @Month INT = NULL;
    IF @MesAtencion IS NOT NULL AND CHARINDEX('-', @MesAtencion) > 0
    BEGIN
        SET @Year = CAST(SUBSTRING(@MesAtencion, 1, 4) AS INT);
        SET @Month = CAST(SUBSTRING(@MesAtencion, 6, 2) AS INT);
    END
    
    DECLARE @OneMonthAgo DATE = DATEADD(month, -1, GETDATE());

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
        ISNULL(a.CveEstatusCita, 1) AS UltimaCitaEstatus
    FROM Solicitantes s
    INNER JOIN (
        SELECT CveSolicitante, MAX(Fecha) as MaxFecha
        FROM AtencionesSolicitante
        GROUP BY CveSolicitante
    ) max_cita ON s.CveSolicitante = max_cita.CveSolicitante
    INNER JOIN AtencionesSolicitante a ON a.CveSolicitante = max_cita.CveSolicitante AND a.Fecha = max_cita.MaxFecha
    WHERE a.Fecha <= @OneMonthAgo
      AND (@CveUnOperativa IS NULL OR @CveUnOperativa = 0 OR a.CveUnOperativa = @CveUnOperativa)
      AND (@Year IS NULL OR (YEAR(a.Fecha) = @Year AND MONTH(a.Fecha) = @Month))
      AND NOT EXISTS (
          SELECT 1 FROM EnvioSeguimientos e
          WHERE e.CveSolicitante = s.CveSolicitante
      )
END
GO
