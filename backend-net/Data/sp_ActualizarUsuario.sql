ALTER PROCEDURE sp_ActualizarUsuario
    @Id INT,
    @UserType NVARCHAR(50),
    @Email NVARCHAR(100),
    @Role NVARCHAR(50),
    @SupervisorId INT = NULL,
    @Nombre NVARCHAR(100),
    @Paterno NVARCHAR(100) = NULL,
    @Materno NVARCHAR(100) = NULL,
    @CveUnOperativa INT = NULL,
    @MensajeError NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- Check if Email is used by another account web (excluding current user)
        IF @UserType = 'INTERNAL'
        BEGIN
            DECLARE @UserName NVARCHAR(100);
            SELECT @UserName = user_name FROM Users WHERE CveUser = @Id;

            IF @UserName IS NULL
            BEGIN
                SET @MensajeError = 'Usuario interno no encontrado.';
                ROLLBACK TRANSACTION;
                RETURN;
            END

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

            DECLARE @NombreCompleto NVARCHAR(100);
            SET @NombreCompleto = LTRIM(RTRIM(@Nombre + ' ' + ISNULL(@Paterno, '') + ' ' + ISNULL(@Materno, '')));

            -- Update Users
            UPDATE Users 
            SET Email = @Email, 
                Rol = @LegacyRole, 
                CveConsejero = @SupervisorId,
                CveUnOperativa = @CveUnOperativa,
                Nombre = @NombreCompleto
            WHERE CveUser = @Id;

            -- Update Acceso_Web
            UPDATE Acceso_Web 
            SET Role = @Role,
                Email = @Email,
                Nombre = @Nombre,
                Paterrno = ISNULL(@Paterno, ''),
                Materno = ISNULL(@Materno, '')
            WHERE UserName = @UserName;

            -- Assign role mapping in UsuarioRoles
            DECLARE @RoleId INT;
            SELECT @RoleId = Id FROM Roles WHERE Nombre = @Role;

            IF @RoleId IS NOT NULL
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM UsuarioRoles WHERE UsuarioId = @Id AND UserType = 'INTERNAL')
                BEGIN
                    INSERT INTO UsuarioRoles (UsuarioId, UserType, RoleId) VALUES (@Id, 'INTERNAL', @RoleId);
                END
                ELSE
                BEGIN
                    UPDATE UsuarioRoles SET RoleId = @RoleId WHERE UsuarioId = @Id AND UserType = 'INTERNAL';
                END
            END
        END
        ELSE
        BEGIN
            -- UserType = BUSCADOR or EMPRESA
            IF EXISTS (SELECT 1 FROM Acceso_Web WHERE Email = @Email AND CveAccesoWeb != @Id)
            BEGIN
                SET @MensajeError = 'El correo ya está en uso por otra cuenta web.';
                ROLLBACK TRANSACTION;
                RETURN;
            END

            UPDATE Acceso_Web 
            SET Role = @Role,
                Email = @Email,
                Nombre = @Nombre,
                Paterrno = ISNULL(@Paterno, ''),
                Materno = ISNULL(@Materno, '')
            WHERE CveAccesoWeb = @Id;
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
