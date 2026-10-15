ALTER PROCEDURE sp_MigrarUsuario
    @CveUser INT,
    @Email NVARCHAR(100),
    @Role NVARCHAR(50),
    @PasswordHash NVARCHAR(256),
    @SupervisorId INT = NULL,
    @CveUnOperativa INT = NULL,
    @Nombre NVARCHAR(100) = NULL,
    @Paterno NVARCHAR(100) = NULL,
    @Materno NVARCHAR(100) = NULL,
    @MensajeError NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- Check if Legacy User Exists
        DECLARE @UserName NVARCHAR(100), @OldNombre NVARCHAR(100);
        SELECT @UserName = user_name, @OldNombre = Nombre FROM Users WHERE CveUser = @CveUser;

        IF @UserName IS NULL
        BEGIN
            SET @MensajeError = 'Usuario legacy no encontrado.';
            ROLLBACK TRANSACTION;
            RETURN;
        END

        -- Check if Email is used by another user
        IF EXISTS (SELECT 1 FROM Acceso_Web WHERE Email = @Email AND UserName != @UserName)
        BEGIN
            SET @MensajeError = 'El correo ya está en uso por otra cuenta web.';
            ROLLBACK TRANSACTION;
            RETURN;
        END

        -- Determine Legacy Role (Users table max 20 chars, maps Consejero_* to Consejero)
        DECLARE @LegacyRole NVARCHAR(20) = @Role;
        IF @Role LIKE 'Consejero_%' OR @Role = 'Apoyo_Consejero'
        BEGIN
            SET @LegacyRole = 'Consejero';
        END

        -- Update Legacy User
        UPDATE Users 
        SET Email = @Email, 
            Rol = @LegacyRole, 
            CveConsejero = ISNULL(@SupervisorId, CveConsejero),
            CveUnOperativa = ISNULL(@CveUnOperativa, CveUnOperativa),
            Nombre = ISNULL(@Nombre, Nombre)
        WHERE CveUser = @CveUser;

        -- Upsert in Acceso_Web
        IF NOT EXISTS (SELECT 1 FROM Acceso_Web WHERE Email = @Email)
        BEGIN
            INSERT INTO Acceso_Web (UserName, Email, Nombre, Paterrno, Materno, PasswordHash, IsEmailConfirmed, Role)
            VALUES (@UserName, @Email, ISNULL(@Nombre, ISNULL(@OldNombre, @UserName)), ISNULL(@Paterno, ''), ISNULL(@Materno, ''), @PasswordHash, 1, @Role);
        END
        ELSE
        BEGIN
            UPDATE Acceso_Web 
            SET Role = @Role,
                Nombre = ISNULL(@Nombre, Nombre),
                Paterrno = ISNULL(@Paterno, Paterrno),
                Materno = ISNULL(@Materno, Materno)
            WHERE Email = @Email;
        END

        -- Assign role mapping in UsuarioRoles
        DECLARE @RoleId INT;
        SELECT @RoleId = Id FROM Roles WHERE Nombre = @Role;

        IF @RoleId IS NOT NULL
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM UsuarioRoles WHERE UsuarioId = @CveUser AND UserType = 'INTERNAL')
            BEGIN
                INSERT INTO UsuarioRoles (UsuarioId, UserType, RoleId) VALUES (@CveUser, 'INTERNAL', @RoleId);
            END
            ELSE
            BEGIN
                UPDATE UsuarioRoles SET RoleId = @RoleId WHERE UsuarioId = @CveUser AND UserType = 'INTERNAL';
            END
        END

        COMMIT TRANSACTION;
        SET @MensajeError = '';
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        SET @MensajeError = ERROR_MESSAGE();
    END CATCH
END
GO
