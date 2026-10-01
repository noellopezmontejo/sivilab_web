IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='NotificacionConsejero' AND xtype='U')
BEGIN
    CREATE TABLE NotificacionConsejero (
        Id INT IDENTITY PRIMARY KEY,
        CveUser INT NOT NULL,
        Mensaje NVARCHAR(MAX) NOT NULL,
        Fecha DATETIME NOT NULL,
        Leida BIT NOT NULL DEFAULT 0,
        Enlace NVARCHAR(500) NULL
    );
END
GO
