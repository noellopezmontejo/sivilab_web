-- ==========================================================================================
-- SPRINT 58: CHAT INTERNO Y RETROALIMENTACIÓN ENTRE CONSEJEROS (SIVILAB)
-- Descripción:
--   1. sp_ObtenerMensajesChat: Consulta mensajes grupales (canal general) o directos
--      entre consejeros, con datos del remitente y destinatario.
--   2. sp_EnviarMensajeChat: Registra un nuevo mensaje interno o retroalimentación.
--   3. sp_MarcarMensajeChatLeido: Marca mensajes como leídos (individual o por remitente).
--   4. sp_ObtenerConsejerosChat: Directorio de consejeros activos con conteo de no leídos.
-- ==========================================================================================

-- ------------------------------------------------------------------------------------------
-- 1. PROCEDIMIENTO: sp_ObtenerMensajesChat
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_ObtenerMensajesChat', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_ObtenerMensajesChat;
GO

CREATE PROCEDURE dbo.sp_ObtenerMensajesChat
    @CveUser INT,
    @DestinatarioId INT = NULL,
    @Canal VARCHAR(50) = NULL,
    @Top INT = 150
AS
BEGIN
    SET NOCOUNT ON;

    IF @Top IS NULL OR @Top <= 0 SET @Top = 150;
    IF @Top > 300 SET @Top = 300;

    SELECT TOP (@Top)
        m.Id,
        m.RemitenteId,
        ISNULL(ur.Nombre, ISNULL(ur.user_name, 'Consejero SIVILAB')) AS RemitenteNombre,
        ur.user_name AS RemitenteUserName,
        ISNULL(ur.Rol, 'Consejero') AS RemitenteRol,
        m.RemitenteType,
        m.DestinatarioId,
        ISNULL(ud.Nombre, ISNULL(ud.user_name, 'Todos los Consejeros')) AS DestinatarioNombre,
        ud.user_name AS DestinatarioUserName,
        m.DestinatarioType,
        ISNULL(m.Asunto, 'GENERAL') AS Asunto,
        m.Mensaje,
        ISNULL(m.Leido, 0) AS Leido,
        m.FechaRegistro,
        CASE WHEN m.RemitenteId = @CveUser THEN 1 ELSE 0 END AS EsMio
    FROM dbo.MensajeInterno m
    LEFT JOIN dbo.Users ur ON m.RemitenteId = ur.CveUser
    LEFT JOIN dbo.Users ud ON m.DestinatarioId = ud.CveUser
    WHERE (
        -- Caso 1: Canal General / Mensajes a todos los consejeros
        (@DestinatarioId IS NULL OR @DestinatarioId = 0)
        AND (m.DestinatarioId IS NULL OR m.DestinatarioId = 0)
        AND (@Canal IS NULL OR @Canal = 'ALL' OR m.Asunto = @Canal)
    ) OR (
        -- Caso 2: Conversación directa 1 a 1 entre @CveUser y @DestinatarioId
        @DestinatarioId IS NOT NULL AND @DestinatarioId > 0
        AND (
            (m.RemitenteId = @CveUser AND m.DestinatarioId = @DestinatarioId)
            OR
            (m.RemitenteId = @DestinatarioId AND m.DestinatarioId = @CveUser)
        )
    )
    ORDER BY m.FechaRegistro ASC;
END;
GO

-- ------------------------------------------------------------------------------------------
-- 2. PROCEDIMIENTO: sp_EnviarMensajeChat
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_EnviarMensajeChat', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_EnviarMensajeChat;
GO

CREATE PROCEDURE dbo.sp_EnviarMensajeChat
    @RemitenteId INT,
    @RemitenteType VARCHAR(20) = 'INTERNAL',
    @DestinatarioId INT = NULL,
    @DestinatarioType VARCHAR(20) = 'INTERNAL',
    @Asunto VARCHAR(200) = 'GENERAL',
    @Mensaje VARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;

    IF @DestinatarioId <= 0 SET @DestinatarioId = NULL;
    IF @Asunto IS NULL OR LTRIM(RTRIM(@Asunto)) = '' SET @Asunto = 'GENERAL';

    INSERT INTO dbo.MensajeInterno (
        RemitenteId,
        RemitenteType,
        DestinatarioId,
        DestinatarioType,
        Asunto,
        Mensaje,
        Leido,
        FechaRegistro
    ) VALUES (
        @RemitenteId,
        @RemitenteType,
        @DestinatarioId,
        @DestinatarioType,
        @Asunto,
        @Mensaje,
        0,
        GETDATE()
    );

    DECLARE @NuevoId INT = SCOPE_IDENTITY();

    SELECT 
        m.Id,
        m.RemitenteId,
        ISNULL(ur.Nombre, ISNULL(ur.user_name, 'Consejero SIVILAB')) AS RemitenteNombre,
        ur.user_name AS RemitenteUserName,
        ISNULL(ur.Rol, 'Consejero') AS RemitenteRol,
        m.DestinatarioId,
        ISNULL(ud.Nombre, 'Todos los Consejeros') AS DestinatarioNombre,
        m.Asunto,
        m.Mensaje,
        m.Leido,
        m.FechaRegistro,
        1 AS EsMio
    FROM dbo.MensajeInterno m
    LEFT JOIN dbo.Users ur ON m.RemitenteId = ur.CveUser
    LEFT JOIN dbo.Users ud ON m.DestinatarioId = ud.CveUser
    WHERE m.Id = @NuevoId;
END;
GO

-- ------------------------------------------------------------------------------------------
-- 3. PROCEDIMIENTO: sp_MarcarMensajeChatLeido
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_MarcarMensajeChatLeido', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_MarcarMensajeChatLeido;
GO

CREATE PROCEDURE dbo.sp_MarcarMensajeChatLeido
    @Id INT = NULL,
    @DestinatarioId INT,
    @RemitenteId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @Id IS NOT NULL AND @Id > 0
    BEGIN
        UPDATE dbo.MensajeInterno
        SET Leido = 1
        WHERE Id = @Id
          AND (DestinatarioId = @DestinatarioId OR DestinatarioId IS NULL);
    END
    ELSE IF @RemitenteId IS NOT NULL AND @RemitenteId > 0
    BEGIN
        UPDATE dbo.MensajeInterno
        SET Leido = 1
        WHERE RemitenteId = @RemitenteId
          AND DestinatarioId = @DestinatarioId
          AND Leido = 0;
    END

    SELECT @@ROWCOUNT AS MensajesActualizados;
END;
GO

-- ------------------------------------------------------------------------------------------
-- 4. PROCEDIMIENTO: sp_ObtenerConsejerosChat
-- ------------------------------------------------------------------------------------------
IF OBJECT_ID('dbo.sp_ObtenerConsejerosChat', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_ObtenerConsejerosChat;
GO

CREATE PROCEDURE dbo.sp_ObtenerConsejerosChat
    @CveUser INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        u.CveUser,
        ISNULL(u.Nombre, u.user_name) AS Nombre,
        u.user_name AS UserName,
        ISNULL(u.Email, '') AS Email,
        ISNULL(u.Rol, 'Consejero') AS Rol,
        u.CveUnOperativa,
        (
            SELECT COUNT(1)
            FROM dbo.MensajeInterno m
            WHERE m.RemitenteId = u.CveUser
              AND m.DestinatarioId = @CveUser
              AND m.Leido = 0
        ) AS MensajesNoLeidos
    FROM dbo.Users u
    WHERE u.Activo = 1
      AND (@CveUser IS NULL OR u.CveUser <> @CveUser)
    ORDER BY u.Nombre ASC;
END;
GO
