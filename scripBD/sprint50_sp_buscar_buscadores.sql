-- ==========================================================================================
-- SPRINT 50: BÚSQUEDA INTELIGENTE DE BUSCADORES DE EMPLEO / CANDIDATOS (SIVILAB)
-- Procedimiento: dbo.sp_BuscarBuscadores
-- Descripción:
--   Permite localizar candidatos de forma ágil y precisa bajo múltiples criterios:
--     1. Búsqueda por Nombre Completo (e.g. 'DEYANIRA RUIZ RODRIGUEZ').
--     2. Búsqueda multi-token / palabras desordenadas (e.g. 'RUIZ DEYANIRA', 'DEYANIRA RODRIGUEZ').
--     3. Búsqueda por CURP (exacta o parcial).
--     4. Búsqueda por Folio o ID numérico de Solicitante.
--     5. Búsqueda por RFC o Correo Electrónico.
-- ==========================================================================================

IF OBJECT_ID('dbo.sp_BuscarBuscadores', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_BuscarBuscadores;
GO

CREATE PROCEDURE dbo.sp_BuscarBuscadores
    @Query VARCHAR(250),
    @Top INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    SET @Query = LTRIM(RTRIM(@Query));
    IF @Query IS NULL OR LEN(@Query) < 2
    BEGIN
        SELECT TOP 0 
            CAST(0 AS INT) AS id,
            CAST(0 AS INT) AS cveSolicitante,
            CAST('' AS VARCHAR(100)) AS nombre,
            CAST('' AS VARCHAR(100)) AS paterno,
            CAST('' AS VARCHAR(100)) AS materno,
            CAST('' AS VARCHAR(18)) AS curp,
            CAST('' AS VARCHAR(50)) AS folio,
            CAST('' AS VARCHAR(150)) AS email,
            CAST('' AS VARCHAR(50)) AS telefono,
            CAST('' AS VARCHAR(10)) AS estatus;
        RETURN;
    END

    IF @Top IS NULL OR @Top <= 0 OR @Top > 100
        SET @Top = 20;

    -- Caso 1: Búsqueda numérica directa por ID de Solicitante o Folio exacto
    DECLARE @NumId INT = TRY_CAST(@Query AS INT);
    IF @NumId IS NOT NULL AND CHARINDEX(' ', @Query) = 0
    BEGIN
        SELECT TOP (@Top)
            s.CveSolicitante AS id,
            s.CveSolicitante AS cveSolicitante,
            ISNULL(s.Nombre, '') AS nombre,
            ISNULL(s.Paterno, '') AS paterno,
            ISNULL(s.Materno, '') AS materno,
            ISNULL(s.Curp, '') AS curp,
            CASE WHEN s.Folio IS NOT NULL AND s.Folio <> '' THEN s.Folio ELSE CAST(s.CveSolicitante AS VARCHAR(20)) END AS folio,
            ISNULL(s.Email, '') AS email,
            ISNULL(s.Telefono, '') AS telefono,
            ISNULL(s.Estatus, 'A') AS estatus
        FROM Solicitante s WITH (NOLOCK)
        WHERE s.CveSolicitante = @NumId OR s.Folio = @Query;
        RETURN;
    END

    -- Caso 2: Búsqueda por CURP (si contiene al menos 10 caracteres alfanuméricos sin espacios)
    IF LEN(@Query) >= 10 AND CHARINDEX(' ', @Query) = 0
    BEGIN
        SELECT TOP (@Top)
            s.CveSolicitante AS id,
            s.CveSolicitante AS cveSolicitante,
            ISNULL(s.Nombre, '') AS nombre,
            ISNULL(s.Paterno, '') AS paterno,
            ISNULL(s.Materno, '') AS materno,
            ISNULL(s.Curp, '') AS curp,
            CASE WHEN s.Folio IS NOT NULL AND s.Folio <> '' THEN s.Folio ELSE CAST(s.CveSolicitante AS VARCHAR(20)) END AS folio,
            ISNULL(s.Email, '') AS email,
            ISNULL(s.Telefono, '') AS telefono,
            ISNULL(s.Estatus, 'A') AS estatus
        FROM Solicitante s WITH (NOLOCK)
        WHERE s.Curp LIKE @Query + '%' OR s.Rfc LIKE @Query + '%'
        ORDER BY s.CveSolicitante DESC;

        IF @@ROWCOUNT > 0 RETURN;
    END

    -- Caso 3: Descomposición de la consulta en palabras clave (hasta 4 tokens)
    DECLARE @T1 VARCHAR(60) = '', @T2 VARCHAR(60) = '', @T3 VARCHAR(60) = '', @T4 VARCHAR(60) = '';
    DECLARE @Pos INT = CHARINDEX(' ', @Query);

    IF @Pos = 0
    BEGIN
        SET @T1 = @Query;
    END
    ELSE
    BEGIN
        SET @T1 = SUBSTRING(@Query, 1, @Pos - 1);
        DECLARE @Rest1 VARCHAR(250) = LTRIM(SUBSTRING(@Query, @Pos + 1, 250));
        SET @Pos = CHARINDEX(' ', @Rest1);
        IF @Pos = 0
            SET @T2 = @Rest1;
        ELSE
        BEGIN
            SET @T2 = SUBSTRING(@Rest1, 1, @Pos - 1);
            DECLARE @Rest2 VARCHAR(250) = LTRIM(SUBSTRING(@Rest1, @Pos + 1, 250));
            SET @Pos = CHARINDEX(' ', @Rest2);
            IF @Pos = 0
                SET @T3 = @Rest2;
            ELSE
            BEGIN
                SET @T3 = SUBSTRING(@Rest2, 1, @Pos - 1);
                SET @T4 = LTRIM(SUBSTRING(@Rest2, @Pos + 1, 250));
            END
        END
    END

    -- Consulta multi-token: Cada palabra clave debe existir en algún campo del candidato
    SELECT TOP (@Top)
        s.CveSolicitante AS id,
        s.CveSolicitante AS cveSolicitante,
        ISNULL(s.Nombre, '') AS nombre,
        ISNULL(s.Paterno, '') AS paterno,
        ISNULL(s.Materno, '') AS materno,
        ISNULL(s.Curp, '') AS curp,
        CASE WHEN s.Folio IS NOT NULL AND s.Folio <> '' THEN s.Folio ELSE CAST(s.CveSolicitante AS VARCHAR(20)) END AS folio,
        ISNULL(s.Email, '') AS email,
        ISNULL(s.Telefono, '') AS telefono,
        ISNULL(s.Estatus, 'A') AS estatus
    FROM Solicitante s WITH (NOLOCK)
    WHERE 
        (@T1 = '' OR (s.Nombre LIKE '%' + @T1 + '%' OR s.Paterno LIKE '%' + @T1 + '%' OR s.Materno LIKE '%' + @T1 + '%' OR s.Curp LIKE '%' + @T1 + '%' OR s.Folio LIKE '%' + @T1 + '%'))
        AND (@T2 = '' OR (s.Nombre LIKE '%' + @T2 + '%' OR s.Paterno LIKE '%' + @T2 + '%' OR s.Materno LIKE '%' + @T2 + '%' OR s.Curp LIKE '%' + @T2 + '%'))
        AND (@T3 = '' OR (s.Nombre LIKE '%' + @T3 + '%' OR s.Paterno LIKE '%' + @T3 + '%' OR s.Materno LIKE '%' + @T3 + '%' OR s.Curp LIKE '%' + @T3 + '%'))
        AND (@T4 = '' OR (s.Nombre LIKE '%' + @T4 + '%' OR s.Paterno LIKE '%' + @T4 + '%' OR s.Materno LIKE '%' + @T4 + '%' OR s.Curp LIKE '%' + @T4 + '%'))
    ORDER BY 
        CASE 
            WHEN s.Curp = @Query THEN 1
            WHEN s.Nombre LIKE @T1 + '%' AND @T2 = '' THEN 2
            WHEN s.Paterno LIKE @T1 + '%' AND @T2 = '' THEN 3
            ELSE 4
        END,
        s.CveSolicitante DESC;
END;
GO

-- ------------------------------------------------------------------------------------------
-- También actualizamos dbo.sp_Seguimiento_GetSolicitantes para que use la misma lógica
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_Seguimiento_GetSolicitantes', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_Seguimiento_GetSolicitantes;
GO

CREATE PROCEDURE dbo.sp_Seguimiento_GetSolicitantes
    @Search VARCHAR(200)
AS
BEGIN
    SET NOCOUNT ON;
    EXEC dbo.sp_BuscarBuscadores @Query = @Search, @Top = 30;
END;
GO
