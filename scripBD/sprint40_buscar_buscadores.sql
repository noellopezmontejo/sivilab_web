IF OBJECT_ID('sp_Consejeros_BuscarBuscadores', 'P') IS NOT NULL 
    DROP PROCEDURE sp_Consejeros_BuscarBuscadores;
GO

CREATE PROCEDURE sp_Consejeros_BuscarBuscadores
    @Query NVARCHAR(250)
AS
BEGIN
    SET NOCOUNT ON;

    IF @Query IS NULL OR LEN(LTRIM(RTRIM(@Query))) = 0
    BEGIN
        SELECT TOP 0 
            CAST(0 AS INT) AS id,
            CAST(0 AS INT) AS cveSolicitante,
            CAST('' AS VARCHAR(100)) AS nombre,
            CAST('' AS VARCHAR(100)) AS paterno,
            CAST('' AS VARCHAR(100)) AS materno,
            CAST('' AS VARCHAR(50)) AS curp,
            CAST('' AS VARCHAR(50)) AS folio,
            CAST('' AS VARCHAR(150)) AS email,
            CAST('' AS VARCHAR(50)) AS telefono;
        RETURN;
    END

    DECLARE @CleanQuery NVARCHAR(250) = LTRIM(RTRIM(@Query));
    
    WHILE CHARINDEX('  ', @CleanQuery) > 0
        SET @CleanQuery = REPLACE(@CleanQuery, '  ', ' ');

    DECLARE @IsNumeric BIT = 0;
    DECLARE @SearchId INT = 0;
    IF ISNUMERIC(@CleanQuery) = 1 AND LEN(@CleanQuery) <= 9
    BEGIN
        SET @IsNumeric = 1;
        SET @SearchId = CAST(@CleanQuery AS INT);
    END

    DECLARE @W1 NVARCHAR(100) = '', @W2 NVARCHAR(100) = '', @W3 NVARCHAR(100) = '', @W4 NVARCHAR(100) = '';
    DECLARE @Pos INT = CHARINDEX(' ', @CleanQuery);
    
    IF @Pos = 0
    BEGIN
        SET @W1 = @CleanQuery;
    END
    ELSE
    BEGIN
        SET @W1 = SUBSTRING(@CleanQuery, 1, @Pos - 1);
        DECLARE @Rem1 NVARCHAR(250) = SUBSTRING(@CleanQuery, @Pos + 1, LEN(@CleanQuery));
        SET @Pos = CHARINDEX(' ', @Rem1);
        IF @Pos = 0
            SET @W2 = @Rem1;
        ELSE
        BEGIN
            SET @W2 = SUBSTRING(@Rem1, 1, @Pos - 1);
            DECLARE @Rem2 NVARCHAR(250) = SUBSTRING(@Rem1, @Pos + 1, LEN(@Rem1));
            SET @Pos = CHARINDEX(' ', @Rem2);
            IF @Pos = 0
                SET @W3 = @Rem2;
            ELSE
            BEGIN
                SET @W3 = SUBSTRING(@Rem2, 1, @Pos - 1);
                SET @W4 = SUBSTRING(@Rem2, @Pos + 1, LEN(@Rem2));
            END
        END
    END

    SELECT TOP 25
        s.CveSolicitante AS id,
        s.CveSolicitante AS cveSolicitante,
        ISNULL(s.Nombre, '') AS nombre,
        ISNULL(s.Paterno, '') AS paterno,
        ISNULL(s.Materno, '') AS materno,
        ISNULL(s.Curp, '') AS curp,
        CASE WHEN s.Folio IS NOT NULL AND LEN(s.Folio) > 0 THEN s.Folio ELSE CAST(s.CveSolicitante AS VARCHAR(50)) END AS folio,
        ISNULL(s.Email, '') AS email,
        ISNULL(s.Telefono, '') AS telefono
    FROM Solicitantes s
    WHERE 
        (@IsNumeric = 1 AND s.CveSolicitante = @SearchId)
        OR (s.Curp LIKE '%' + @CleanQuery + '%')
        OR (s.Folio LIKE '%' + @CleanQuery + '%')
        OR (
            (LEN(@W1) > 0 AND (CONCAT(ISNULL(s.Nombre,''), ' ', ISNULL(s.Paterno,''), ' ', ISNULL(s.Materno,'')) LIKE '%' + @W1 + '%' OR s.Curp LIKE '%' + @W1 + '%' OR s.Folio LIKE '%' + @W1 + '%'))
            AND (LEN(@W2) = 0 OR CONCAT(ISNULL(s.Nombre,''), ' ', ISNULL(s.Paterno,''), ' ', ISNULL(s.Materno,'')) LIKE '%' + @W2 + '%')
            AND (LEN(@W3) = 0 OR CONCAT(ISNULL(s.Nombre,''), ' ', ISNULL(s.Paterno,''), ' ', ISNULL(s.Materno,'')) LIKE '%' + @W3 + '%')
            AND (LEN(@W4) = 0 OR CONCAT(ISNULL(s.Nombre,''), ' ', ISNULL(s.Paterno,''), ' ', ISNULL(s.Materno,'')) LIKE '%' + @W4 + '%')
        )
    ORDER BY 
        CASE 
            WHEN @IsNumeric = 1 AND s.CveSolicitante = @SearchId THEN 1
            WHEN s.Curp = @CleanQuery THEN 2
            WHEN s.Folio = @CleanQuery THEN 3
            WHEN CONCAT(ISNULL(s.Nombre,''), ' ', ISNULL(s.Paterno,''), ' ', ISNULL(s.Materno,'')) LIKE @CleanQuery + '%' THEN 4
            ELSE 5
        END,
        s.Fecha_Alta DESC,
        s.CveSolicitante DESC;
END
GO
