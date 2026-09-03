-- =====================================================================
-- SPRINT 0: PREPARACIÓN Y AMPLIACIÓN DE LA BASE DE DATOS dbempleos
-- ESTRATEGIA: AMPLIAR SIN ALTERAR ESTRUCTURA EXISTENTE
-- SCHEMA CANÓNICO: dbo
-- =====================================================================

USE dbempleos;
GO

-- 1. COLUMNAS CALCULADAS PARA FECHAS EN PARALELO (NO DESTRUCTIVO)
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Solicitante') AND name = 'Fecha_Alta_dt')
BEGIN
    ALTER TABLE dbo.Solicitante ADD Fecha_Alta_dt AS TRY_CAST(Fecha_Alta AS DATE);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.AtencionSolicitante') AND name = 'Fecha_dt')
BEGIN
    ALTER TABLE dbo.AtencionSolicitante ADD Fecha_dt AS TRY_CAST(Fecha AS DATE);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CatEmpresa') AND name = 'FechaRegistro_dt')
BEGIN
    ALTER TABLE dbo.CatEmpresa ADD FechaRegistro_dt AS TRY_CAST(FechaRegistro AS DATE);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Vacantes') AND name = 'Fecha_dt')
BEGIN
    ALTER TABLE dbo.Vacantes ADD Fecha_dt AS TRY_CAST(Fecha AS DATE);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.EnvioSeguimiento') AND name = 'FechaEnvio_dt')
BEGIN
    ALTER TABLE dbo.EnvioSeguimiento ADD FechaEnvio_dt AS TRY_CAST(FechaEnvio AS DATE);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.EnvioSeguimiento') AND name = 'FechaCol_dt')
BEGIN
    ALTER TABLE dbo.EnvioSeguimiento ADD FechaCol_dt AS TRY_CAST(FechaCol AS DATE);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.EnvioSeguimiento') AND name = 'FechaRechazo_dt')
BEGIN
    ALTER TABLE dbo.EnvioSeguimiento ADD FechaRechazo_dt AS TRY_CAST(FechaRechazo AS DATE);
END
GO


-- 2. TABLAS NUEVAS (TABLA NUEVA v2)

-- Roles
IF OBJECT_ID('dbo.Roles', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Roles (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Nombre VARCHAR(50) NOT NULL UNIQUE
    );
    -- TABLA NUEVA v2
END
GO

-- UsuarioRoles
IF OBJECT_ID('dbo.UsuarioRoles', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.UsuarioRoles (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UsuarioId INT NOT NULL,
        UserType VARCHAR(20) NOT NULL CHECK (UserType IN ('INTERNAL', 'BUSCADOR', 'EMPRESA')),
        RoleId INT NOT NULL,
        CONSTRAINT FK_UsuarioRoles_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles(Id)
    );
    -- TABLA NUEVA v2
END
GO

-- RefreshTokens
IF OBJECT_ID('dbo.RefreshTokens', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.RefreshTokens (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UsuarioId INT NOT NULL,
        UserType VARCHAR(20) NOT NULL,
        Token VARCHAR(255) NOT NULL UNIQUE,
        FechaExpiracion DATETIME NOT NULL,
        Revocado BIT NOT NULL DEFAULT 0,
        FechaCreacion DATETIME DEFAULT GETDATE()
    );
    -- TABLA NUEVA v2
END
GO

-- SolicitudHabilidades
IF OBJECT_ID('dbo.SolicitudHabilidades', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SolicitudHabilidades (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdSolicitud INT NOT NULL,
        IdHabilidad INT NOT NULL,
        CONSTRAINT FK_SolicitudHabilidades_Solicitante FOREIGN KEY (IdSolicitud) REFERENCES dbo.Solicitante(CveSolicitante)
    );
    -- TABLA NUEVA v2
END
GO

-- SolicitudModalidad
IF OBJECT_ID('dbo.SolicitudModalidad', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SolicitudModalidad (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdSolicitud INT NOT NULL,
        Modalidad VARCHAR(50) NOT NULL CHECK (Modalidad IN ('Presencial', 'Home Office', 'Hibrido')),
        CONSTRAINT FK_SolicitudModalidad_Solicitante FOREIGN KEY (IdSolicitud) REFERENCES dbo.Solicitante(CveSolicitante)
    );
    -- TABLA NUEVA v2
END
GO

-- PostulacionEstatus
IF OBJECT_ID('dbo.PostulacionEstatus', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PostulacionEstatus (
        Id INT PRIMARY KEY,
        Descripcion VARCHAR(50) NOT NULL UNIQUE
    );
    -- TABLA NUEVA v2
END
GO

-- MatchingScore
IF OBJECT_ID('dbo.MatchingScore', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.MatchingScore (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdSolicitud INT NOT NULL,
        IdVacante INT NOT NULL,
        ScorePuesto DECIMAL(5,2) NOT NULL DEFAULT 0,
        ScoreEscolaridad DECIMAL(5,2) NOT NULL DEFAULT 0,
        ScoreSalario DECIMAL(5,2) NOT NULL DEFAULT 0,
        ScoreUbicacion DECIMAL(5,2) NOT NULL DEFAULT 0,
        ScoreHabilidades DECIMAL(5,2) NOT NULL DEFAULT 0,
        ScoreModalidad DECIMAL(5,2) NOT NULL DEFAULT 0,
        ScoreTotal DECIMAL(5,2) NOT NULL DEFAULT 0,
        FechaCalculo DATETIME DEFAULT GETDATE(),
        CONSTRAINT FK_MatchingScore_Solicitante FOREIGN KEY (IdSolicitud) REFERENCES dbo.Solicitante(CveSolicitante),
        CONSTRAINT FK_MatchingScore_Vacantes FOREIGN KEY (IdVacante) REFERENCES dbo.Vacantes(CveVacante)
    );
    -- TABLA NUEVA v2
END
GO

-- VacanteModalidad
IF OBJECT_ID('dbo.VacanteModalidad', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.VacanteModalidad (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdVacante INT NOT NULL,
        Modalidad VARCHAR(50) NOT NULL CHECK (Modalidad IN ('Presencial', 'Home Office', 'Hibrido')),
        CONSTRAINT FK_VacanteModalidad_Vacantes FOREIGN KEY (IdVacante) REFERENCES dbo.Vacantes(CveVacante)
    );
    -- TABLA NUEVA v2
END
GO

-- EmpresaContacto
IF OBJECT_ID('dbo.EmpresaContacto', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.EmpresaContacto (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdEmpresa INT NOT NULL,
        Nombre VARCHAR(150) NOT NULL,
        Puesto VARCHAR(100),
        Telefono VARCHAR(20),
        Email VARCHAR(150),
        CONSTRAINT FK_EmpresaContacto_CatEmpresa FOREIGN KEY (IdEmpresa) REFERENCES dbo.CatEmpresa(CveEmpresa)
    );
    -- TABLA NUEVA v2
END
GO

-- ColocacionDetalle
IF OBJECT_ID('dbo.ColocacionDetalle', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.ColocacionDetalle (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdEnvio INT NOT NULL,
        FechaColocacion DATETIME NOT NULL DEFAULT GETDATE(),
        IdPuesto INT,
        SalarioReal DECIMAL(18,2),
        Observaciones VARCHAR(MAX),
        CONSTRAINT FK_ColocacionDetalle_EnvioSeguimiento FOREIGN KEY (IdEnvio) REFERENCES dbo.EnvioSeguimiento(CveEnvio)
    );
    -- TABLA NUEVA v2
END
GO

-- SeguimientoPostColocacion
IF OBJECT_ID('dbo.SeguimientoPostColocacion', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SeguimientoPostColocacion (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdColocacion INT NOT NULL,
        FechaSeguimiento DATETIME NOT NULL DEFAULT GETDATE(),
        EstatusLaboral VARCHAR(50) NOT NULL,
        Comentarios VARCHAR(MAX),
        IdConsejero INT,
        CONSTRAINT FK_SeguimientoPostColocacion_ColocacionDetalle FOREIGN KEY (IdColocacion) REFERENCES dbo.ColocacionDetalle(Id),
        CONSTRAINT FK_SeguimientoPostColocacion_Users FOREIGN KEY (IdConsejero) REFERENCES dbo.Users(CveUser)
    );
    -- TABLA NUEVA v2
END
GO

-- NotificacionCita
IF OBJECT_ID('dbo.NotificacionCita', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.NotificacionCita (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdCita INT NOT NULL,
        EstatusEnvio VARCHAR(20) NOT NULL CHECK (EstatusEnvio IN ('Enviado', 'Fallo', 'Pendiente')),
        FechaEnvio DATETIME DEFAULT GETDATE(),
        Mensaje VARCHAR(MAX),
        CONSTRAINT FK_NotificacionCita_CitaSolicitante FOREIGN KEY (IdCita) REFERENCES dbo.CitaSolicitante(CveCita)
    );
    -- TABLA NUEVA v2
END
GO

-- ReprogramacionCita
IF OBJECT_ID('dbo.ReprogramacionCita', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.ReprogramacionCita (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        IdCita INT NOT NULL,
        FechaAnterior VARCHAR(20),
        HoraAnterior VARCHAR(20),
        FechaNueva VARCHAR(20),
        HoraNueva VARCHAR(20),
        Motivo VARCHAR(MAX),
        FechaRegistro DATETIME DEFAULT GETDATE(),
        CONSTRAINT FK_ReprogramacionCita_CitaSolicitante FOREIGN KEY (IdCita) REFERENCES dbo.CitaSolicitante(CveCita)
    );
    -- TABLA NUEVA v2
END
GO

-- KPI_Dashboard
IF OBJECT_ID('dbo.KPI_Dashboard', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.KPI_Dashboard (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        FechaCalculo DATETIME DEFAULT GETDATE(),
        TotalBuscadores INT,
        TotalVacantes INT,
        TotalColocados INT,
        TasaColocacion DECIMAL(5,2)
    );
    -- TABLA NUEVA v2
END
GO

-- AuditLog
IF OBJECT_ID('dbo.AuditLog', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuditLog (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UsuarioId INT,
        UserType VARCHAR(20),
        Accion VARCHAR(100) NOT NULL,
        Tabla VARCHAR(100),
        FilaId INT,
        ValoresAnteriores VARCHAR(MAX),
        ValoresNuevos VARCHAR(MAX),
        FechaRegistro DATETIME DEFAULT GETDATE()
    );
    -- TABLA NUEVA v2
END
GO

-- MensajeInterno
IF OBJECT_ID('dbo.MensajeInterno', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.MensajeInterno (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        RemitenteId INT,
        RemitenteType VARCHAR(20),
        DestinatarioId INT,
        DestinatarioType VARCHAR(20),
        Asunto VARCHAR(200),
        Mensaje VARCHAR(MAX),
        Leido BIT DEFAULT 0,
        FechaRegistro DATETIME DEFAULT GETDATE()
    );
    -- TABLA NUEVA v2
END
GO


-- 3. UNIFICACIÓN DE USUARIOS A TRAVÉS DE VISTA vw_UsuariosActivos
IF OBJECT_ID('dbo.vw_UsuariosActivos', 'V') IS NOT NULL
BEGIN
    DROP VIEW dbo.vw_UsuariosActivos;
END
GO

CREATE VIEW dbo.vw_UsuariosActivos AS
SELECT 
    Id = CAST(u.CveUser AS INT), 
    Username = a.UserName, 
    Email = a.Email, 
    PasswordHash = a.PasswordHash, 
    UserType = 'INTERNAL',
    Activo = CAST(COALESCE(u.Activo, 1) AS BIT),
    AsociadoId = CAST(u.CveUser AS INT)
FROM dbo.Acceso_Web a
INNER JOIN dbo.Users u ON a.Email = u.Email
WHERE a.Role IN ('Administrador', 'Consejero', 'Estadistica')
UNION ALL
SELECT 
    Id = CAST(a.CveAccesoWeb AS INT),
    Username = a.UserName,
    Email = a.Email,
    PasswordHash = a.PasswordHash,
    UserType = 'BUSCADOR',
    Activo = CAST(1 AS BIT),
    AsociadoId = CAST(s.CveSolicitante AS INT)
FROM dbo.Acceso_Web a
LEFT JOIN dbo.Solicitante s ON a.Curp = s.Curp OR a.Email = s.Email
WHERE a.Role = 'Candidato' OR a.Role = 'Buscador'
UNION ALL
SELECT 
    Id = CAST(e.CveEmpresa AS INT),
    Username = e.Email,
    Email = e.Email,
    PasswordHash = e.Password,
    UserType = 'EMPRESA',
    Activo = CAST(1 AS BIT),
    AsociadoId = CAST(e.CveEmpresa AS INT)
FROM dbo.CatEmpresa e
WHERE e.Email IS NOT NULL AND e.Email <> '';
GO


-- 4. SEMILLA DE DATOS BÁSICOS
-- Roles del Sistema
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Nombre = 'Administrador')
    INSERT INTO dbo.Roles (Nombre) VALUES ('Administrador');
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Nombre = 'Consejero')
    INSERT INTO dbo.Roles (Nombre) VALUES ('Consejero');
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Nombre = 'Estadistica')
    INSERT INTO dbo.Roles (Nombre) VALUES ('Estadistica');
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Nombre = 'Empresa')
    INSERT INTO dbo.Roles (Nombre) VALUES ('Empresa');
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE Nombre = 'Buscador')
    INSERT INTO dbo.Roles (Nombre) VALUES ('Buscador');

-- Estatus de Postulación
IF NOT EXISTS (SELECT 1 FROM dbo.PostulacionEstatus WHERE Id = 1)
    INSERT INTO dbo.PostulacionEstatus (Id, Descripcion) VALUES (1, 'Postulado');
IF NOT EXISTS (SELECT 1 FROM dbo.PostulacionEstatus WHERE Id = 2)
    INSERT INTO dbo.PostulacionEstatus (Id, Descripcion) VALUES (2, 'Entrevista');
IF NOT EXISTS (SELECT 1 FROM dbo.PostulacionEstatus WHERE Id = 3)
    INSERT INTO dbo.PostulacionEstatus (Id, Descripcion) VALUES (3, 'Rechazado');
IF NOT EXISTS (SELECT 1 FROM dbo.PostulacionEstatus WHERE Id = 4)
    INSERT INTO dbo.PostulacionEstatus (Id, Descripcion) VALUES (4, 'Colocado');
GO


-- 5. TRIGGERS DE AUDITORÍA (TABLAS CRÍTICAS: Solicitante, Vacantes, EnvioSeguimiento)

-- Trigger para Solicitante
IF OBJECT_ID('dbo.trg_Audit_Solicitante', 'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_Audit_Solicitante;
GO

CREATE TRIGGER dbo.trg_Audit_Solicitante
ON dbo.Solicitante
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @accion VARCHAR(100);
    DECLARE @valoresAnteriores VARCHAR(MAX);
    DECLARE @valoresNuevos VARCHAR(MAX);
    DECLARE @filaId INT;

    IF EXISTS (SELECT * FROM inserted) AND EXISTS (SELECT * FROM deleted)
    BEGIN
        SET @accion = 'UPDATE';
        SELECT TOP 1 @filaId = CveSolicitante FROM inserted;
        
        SET @valoresAnteriores = (
            SELECT CveSolicitante, Folio, Id_Sol, Fecha_Alta, Fecha_UltimaVisita, CveOcupacion, Rfc, Curp, ALTERNA, Paterno, Materno, Nombre, NOMBRESISNE, CveEstadoNac, CveMunicipioNac, CveEstado, CveMunicipio, MUNICIPIO, CveLocalidad, COLONIA, Direccion, Localizacion, Cp, Telefono, CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, Fechanac, Edad, Lugarnace, CveSexo, CveEdoCivil, Estatura, CveComplexion, CveTransporte, CveMedioLocalizacion, Residencia, CveLicenciaManejo, CveCartilla, Imss, BajaImss, Motocicleta, Otralic, CveEscolaridad, CveEscuela, CveCarreras, Constancia, CveEscolaridadPost, CveEscuelaPost, Constanciapost, Otrosestudios, Estactual, Qestudia, CveHorario, Dejoest, CvePorque, Razondejoestudiar, Sitrabaja, CveSiTrab, CveNoTrabaja, CveOtroMedio, CveFacilpalabra, CvePresentaFisica, CvePresentacion, Capacitacion, Oficio, CveEspecialCap, Recursos, Dependientes, Menores, Mayores, Ingresomensual, CveVivienda, OtroVivienda, CveMatVivienda, CveSostenEcono, Otrosostenecono, RentaMensual, Radio, Carteles, Periodico, TV, OtroMedio, CveUbicacion, Observacion, Estatus, Consejero, UbicacionIntelectual, Email, Diagnostico, Porcentaje, DatosNo, Procedencia, procedencia_cap, user_name, user_name_edit, fecha_edicion, password, CveMunicipioNac2, CveMunicipio2, CveLocalidad2, AreaDomina, Publicar, TipoAlta, StatusAlta, NSS, CveUnOperativa, Taller, FechaRegistro, FolioSIISNE, CvePerfilamiento, PerfilamientoPdf, CveEstatusPerfilamiento, CveTipoAE, CveGrupoAE, Fecha_Alta_dt
            FROM deleted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
        
        SET @valoresNuevos = (
            SELECT CveSolicitante, Folio, Id_Sol, Fecha_Alta, Fecha_UltimaVisita, CveOcupacion, Rfc, Curp, ALTERNA, Paterno, Materno, Nombre, NOMBRESISNE, CveEstadoNac, CveMunicipioNac, CveEstado, CveMunicipio, MUNICIPIO, CveLocalidad, COLONIA, Direccion, Localizacion, Cp, Telefono, CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, Fechanac, Edad, Lugarnace, CveSexo, CveEdoCivil, Estatura, CveComplexion, CveTransporte, CveMedioLocalizacion, Residencia, CveLicenciaManejo, CveCartilla, Imss, BajaImss, Motocicleta, Otralic, CveEscolaridad, CveEscuela, CveCarreras, Constancia, CveEscolaridadPost, CveEscuelaPost, Constanciapost, Otrosestudios, Estactual, Qestudia, CveHorario, Dejoest, CvePorque, Razondejoestudiar, Sitrabaja, CveSiTrab, CveNoTrabaja, CveOtroMedio, CveFacilpalabra, CvePresentaFisica, CvePresentacion, Capacitacion, Oficio, CveEspecialCap, Recursos, Dependientes, Menores, Mayores, Ingresomensual, CveVivienda, OtroVivienda, CveMatVivienda, CveSostenEcono, Otrosostenecono, RentaMensual, Radio, Carteles, Periodico, TV, OtroMedio, CveUbicacion, Observacion, Estatus, Consejero, UbicacionIntelectual, Email, Diagnostico, Porcentaje, DatosNo, Procedencia, procedencia_cap, user_name, user_name_edit, fecha_edicion, password, CveMunicipioNac2, CveMunicipio2, CveLocalidad2, AreaDomina, Publicar, TipoAlta, StatusAlta, NSS, CveUnOperativa, Taller, FechaRegistro, FolioSIISNE, CvePerfilamiento, PerfilamientoPdf, CveEstatusPerfilamiento, CveTipoAE, CveGrupoAE, Fecha_Alta_dt
            FROM inserted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END
    ELSE IF EXISTS (SELECT * FROM inserted)
    BEGIN
        SET @accion = 'INSERT';
        SELECT TOP 1 @filaId = CveSolicitante FROM inserted;
        
        SET @valoresNuevos = (
            SELECT CveSolicitante, Folio, Id_Sol, Fecha_Alta, Fecha_UltimaVisita, CveOcupacion, Rfc, Curp, ALTERNA, Paterno, Materno, Nombre, NOMBRESISNE, CveEstadoNac, CveMunicipioNac, CveEstado, CveMunicipio, MUNICIPIO, CveLocalidad, COLONIA, Direccion, Localizacion, Cp, Telefono, CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, Fechanac, Edad, Lugarnace, CveSexo, CveEdoCivil, Estatura, CveComplexion, CveTransporte, CveMedioLocalizacion, Residencia, CveLicenciaManejo, CveCartilla, Imss, BajaImss, Motocicleta, Otralic, CveEscolaridad, CveEscuela, CveCarreras, Constancia, CveEscolaridadPost, CveEscuelaPost, Constanciapost, Otrosestudios, Estactual, Qestudia, CveHorario, Dejoest, CvePorque, Razondejoestudiar, Sitrabaja, CveSiTrab, CveNoTrabaja, CveOtroMedio, CveFacilpalabra, CvePresentaFisica, CvePresentacion, Capacitacion, Oficio, CveEspecialCap, Recursos, Dependientes, Menores, Mayores, Ingresomensual, CveVivienda, OtroVivienda, CveMatVivienda, CveSostenEcono, Otrosostenecono, RentaMensual, Radio, Carteles, Periodico, TV, OtroMedio, CveUbicacion, Observacion, Estatus, Consejero, UbicacionIntelectual, Email, Diagnostico, Porcentaje, DatosNo, Procedencia, procedencia_cap, user_name, user_name_edit, fecha_edicion, password, CveMunicipioNac2, CveMunicipio2, CveLocalidad2, AreaDomina, Publicar, TipoAlta, StatusAlta, NSS, CveUnOperativa, Taller, FechaRegistro, FolioSIISNE, CvePerfilamiento, PerfilamientoPdf, CveEstatusPerfilamiento, CveTipoAE, CveGrupoAE, Fecha_Alta_dt
            FROM inserted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END
    ELSE IF EXISTS (SELECT * FROM deleted)
    BEGIN
        SET @accion = 'DELETE';
        SELECT TOP 1 @filaId = CveSolicitante FROM deleted;
        
        SET @valoresAnteriores = (
            SELECT CveSolicitante, Folio, Id_Sol, Fecha_Alta, Fecha_UltimaVisita, CveOcupacion, Rfc, Curp, ALTERNA, Paterno, Materno, Nombre, NOMBRESISNE, CveEstadoNac, CveMunicipioNac, CveEstado, CveMunicipio, MUNICIPIO, CveLocalidad, COLONIA, Direccion, Localizacion, Cp, Telefono, CveNacionalidad, CvePaisOrigen, CveSituacionMigratoria, Fechanac, Edad, Lugarnace, CveSexo, CveEdoCivil, Estatura, CveComplexion, CveTransporte, CveMedioLocalizacion, Residencia, CveLicenciaManejo, CveCartilla, Imss, BajaImss, Motocicleta, Otralic, CveEscolaridad, CveEscuela, CveCarreras, Constancia, CveEscolaridadPost, CveEscuelaPost, Constanciapost, Otrosestudios, Estactual, Qestudia, CveHorario, Dejoest, CvePorque, Razondejoestudiar, Sitrabaja, CveSiTrab, CveNoTrabaja, CveOtroMedio, CveFacilpalabra, CvePresentaFisica, CvePresentacion, Capacitacion, Oficio, CveEspecialCap, Recursos, Dependientes, Menores, Mayores, Ingresomensual, CveVivienda, OtroVivienda, CveMatVivienda, CveSostenEcono, Otrosostenecono, RentaMensual, Radio, Carteles, Periodico, TV, OtroMedio, CveUbicacion, Observacion, Estatus, Consejero, UbicacionIntelectual, Email, Diagnostico, Porcentaje, DatosNo, Procedencia, procedencia_cap, user_name, user_name_edit, fecha_edicion, password, CveMunicipioNac2, CveMunicipio2, CveLocalidad2, AreaDomina, Publicar, TipoAlta, StatusAlta, NSS, CveUnOperativa, Taller, FechaRegistro, FolioSIISNE, CvePerfilamiento, PerfilamientoPdf, CveEstatusPerfilamiento, CveTipoAE, CveGrupoAE, Fecha_Alta_dt
            FROM deleted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END

    INSERT INTO dbo.AuditLog (UsuarioId, UserType, Accion, Tabla, FilaId, ValoresAnteriores, ValoresNuevos)
    VALUES (NULL, 'INTERNAL', @accion, 'Solicitante', @filaId, @valoresAnteriores, @valoresNuevos);
END;
GO

-- Trigger para Vacantes
IF OBJECT_ID('dbo.trg_Audit_Vacantes', 'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_Audit_Vacantes;
GO

CREATE TRIGGER dbo.trg_Audit_Vacantes
ON dbo.Vacantes
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @accion VARCHAR(100);
    DECLARE @valoresAnteriores VARCHAR(MAX);
    DECLARE @valoresNuevos VARCHAR(MAX);
    DECLARE @filaId INT;

    IF EXISTS (SELECT * FROM inserted) AND EXISTS (SELECT * FROM deleted)
    BEGIN
        SET @accion = 'UPDATE';
        SELECT TOP 1 @filaId = CveVacante FROM inserted;
        
        SET @valoresAnteriores = (
            SELECT CveVacante, NoVacante, CveOcupacion, PuestoOfrecido, Fecha, CveUnOpertiva, EntFederativa, CveTipoEmp, CveTurno, HorarioDe, HorarioA, NoPlazas, Salario, CveOrigenVac, CveExperiencia, CveEscolaridadMin, CveEscolaridadMax, Edad1, Edad2, CveSexo, CveEdoCivil, CveComplexion, Estatura, PresentaFisica, PresentaAline, Viajar, Radicar, CveLicenciaManejo, Pasaporte, CveCartilla, OtrosReq, Actividades, PrestacionesLey, Capacitacion, Planta, Promocion, OtrasPrest, CveEmpresa, PSServicio, PuestoPSS, Entrevistador, PuestoEntr, HorarioEntr, DiaEntr, CveInfoSEE, CveExpSEE, CveDificultades, CveConsejero, [Año], Estatus, Vigencia, Especialidad, especial, FechaCancelacion, Captura, NombreCaptura, TipoVacante, FechaReactivacion, Id_ConsejeReactivacion, NombreReactivacion, UbicacionIntelectual, LicMotociclista, FacilidadPalabra, CveUbicacion, Porcentaje, DatosNo, CapDiferentes, Chambatel, Web, MiChamba, Chambanet, Prioridad, UltimaModificacion, ConsejeroAcceso, CveOcupacion1, CveExperiencia1, CveOcupacion2, CveExperiencia2, CveOcupacion3, CveExperiencia3, CveOcupacion4, CveExperiencia4, Procedencia, procedencia_cap, CveEstado, CveMunicipio, CveLocalidad, DirUbicacion, TelUbicacion, CorreoEUbicacion, user_name, user_name_edit, Fecha_Edicion, CveEmpresa2, CveMunicipios2, user_name_seg, Fecha_Seguimiento, CveViaSeguimiento, FolioSIISNE, FechaRegistro, Vinculados, Colocados, CveCategoria, NombreCategoria, Fecha_dt
            FROM deleted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
        
        SET @valoresNuevos = (
            SELECT CveVacante, NoVacante, CveOcupacion, PuestoOfrecido, Fecha, CveUnOpertiva, EntFederativa, CveTipoEmp, CveTurno, HorarioDe, HorarioA, NoPlazas, Salario, CveOrigenVac, CveExperiencia, CveEscolaridadMin, CveEscolaridadMax, Edad1, Edad2, CveSexo, CveEdoCivil, CveComplexion, Estatura, PresentaFisica, PresentaAline, Viajar, Radicar, CveLicenciaManejo, Pasaporte, CveCartilla, OtrosReq, Actividades, PrestacionesLey, Capacitacion, Planta, Promocion, OtrasPrest, CveEmpresa, PSServicio, PuestoPSS, Entrevistador, PuestoEntr, HorarioEntr, DiaEntr, CveInfoSEE, CveExpSEE, CveDificultades, CveConsejero, [Año], Estatus, Vigencia, Especialidad, especial, FechaCancelacion, Captura, NombreCaptura, TipoVacante, FechaReactivacion, Id_ConsejeReactivacion, NombreReactivacion, UbicacionIntelectual, LicMotociclista, FacilidadPalabra, CveUbicacion, Porcentaje, DatosNo, CapDiferentes, Chambatel, Web, MiChamba, Chambanet, Prioridad, UltimaModificacion, ConsejeroAcceso, CveOcupacion1, CveExperiencia1, CveOcupacion2, CveExperiencia2, CveOcupacion3, CveExperiencia3, CveOcupacion4, CveExperiencia4, Procedencia, procedencia_cap, CveEstado, CveMunicipio, CveLocalidad, DirUbicacion, TelUbicacion, CorreoEUbicacion, user_name, user_name_edit, Fecha_Edicion, CveEmpresa2, CveMunicipios2, user_name_seg, Fecha_Seguimiento, CveViaSeguimiento, FolioSIISNE, FechaRegistro, Vinculados, Colocados, CveCategoria, NombreCategoria, Fecha_dt
            FROM inserted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END
    ELSE IF EXISTS (SELECT * FROM inserted)
    BEGIN
        SET @accion = 'INSERT';
        SELECT TOP 1 @filaId = CveVacante FROM inserted;
        
        SET @valoresNuevos = (
            SELECT CveVacante, NoVacante, CveOcupacion, PuestoOfrecido, Fecha, CveUnOpertiva, EntFederativa, CveTipoEmp, CveTurno, HorarioDe, HorarioA, NoPlazas, Salario, CveOrigenVac, CveExperiencia, CveEscolaridadMin, CveEscolaridadMax, Edad1, Edad2, CveSexo, CveEdoCivil, CveComplexion, Estatura, PresentaFisica, PresentaAline, Viajar, Radicar, CveLicenciaManejo, Pasaporte, CveCartilla, OtrosReq, Actividades, PrestacionesLey, Capacitacion, Planta, Promocion, OtrasPrest, CveEmpresa, PSServicio, PuestoPSS, Entrevistador, PuestoEntr, HorarioEntr, DiaEntr, CveInfoSEE, CveExpSEE, CveDificultades, CveConsejero, [Año], Estatus, Vigencia, Especialidad, especial, FechaCancelacion, Captura, NombreCaptura, TipoVacante, FechaReactivacion, Id_ConsejeReactivacion, NombreReactivacion, UbicacionIntelectual, LicMotociclista, FacilidadPalabra, CveUbicacion, Porcentaje, DatosNo, CapDiferentes, Chambatel, Web, MiChamba, Chambanet, Prioridad, UltimaModificacion, ConsejeroAcceso, CveOcupacion1, CveExperiencia1, CveOcupacion2, CveExperiencia2, CveOcupacion3, CveExperiencia3, CveOcupacion4, CveExperiencia4, Procedencia, procedencia_cap, CveEstado, CveMunicipio, CveLocalidad, DirUbicacion, TelUbicacion, CorreoEUbicacion, user_name, user_name_edit, Fecha_Edicion, CveEmpresa2, CveMunicipios2, user_name_seg, Fecha_Seguimiento, CveViaSeguimiento, FolioSIISNE, FechaRegistro, Vinculados, Colocados, CveCategoria, NombreCategoria, Fecha_dt
            FROM inserted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END
    ELSE IF EXISTS (SELECT * FROM deleted)
    BEGIN
        SET @accion = 'DELETE';
        SELECT TOP 1 @filaId = CveVacante FROM deleted;
        
        SET @valoresAnteriores = (
            SELECT CveVacante, NoVacante, CveOcupacion, PuestoOfrecido, Fecha, CveUnOpertiva, EntFederativa, CveTipoEmp, CveTurno, HorarioDe, HorarioA, NoPlazas, Salario, CveOrigenVac, CveExperiencia, CveEscolaridadMin, CveEscolaridadMax, Edad1, Edad2, CveSexo, CveEdoCivil, CveComplexion, Estatura, PresentaFisica, PresentaAline, Viajar, Radicar, CveLicenciaManejo, Pasaporte, CveCartilla, OtrosReq, Actividades, PrestacionesLey, Capacitacion, Planta, Promocion, OtrasPrest, CveEmpresa, PSServicio, PuestoPSS, Entrevistador, PuestoEntr, HorarioEntr, DiaEntr, CveInfoSEE, CveExpSEE, CveDificultades, CveConsejero, [Año], Estatus, Vigencia, Especialidad, especial, FechaCancelacion, Captura, NombreCaptura, TipoVacante, FechaReactivacion, Id_ConsejeReactivacion, NombreReactivacion, UbicacionIntelectual, LicMotociclista, FacilidadPalabra, CveUbicacion, Porcentaje, DatosNo, CapDiferentes, Chambatel, Web, MiChamba, Chambanet, Prioridad, UltimaModificacion, ConsejeroAcceso, CveOcupacion1, CveExperiencia1, CveOcupacion2, CveExperiencia2, CveOcupacion3, CveExperiencia3, CveOcupacion4, CveExperiencia4, Procedencia, procedencia_cap, CveEstado, CveMunicipio, CveLocalidad, DirUbicacion, TelUbicacion, CorreoEUbicacion, user_name, user_name_edit, Fecha_Edicion, CveEmpresa2, CveMunicipios2, user_name_seg, Fecha_Seguimiento, CveViaSeguimiento, FolioSIISNE, FechaRegistro, Vinculados, Colocados, CveCategoria, NombreCategoria, Fecha_dt
            FROM deleted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END

    INSERT INTO dbo.AuditLog (UsuarioId, UserType, Accion, Tabla, FilaId, ValoresAnteriores, ValoresNuevos)
    VALUES (NULL, 'INTERNAL', @accion, 'Vacantes', @filaId, @valoresAnteriores, @valoresNuevos);
END;
GO

-- Trigger para EnvioSeguimiento
IF OBJECT_ID('dbo.trg_Audit_EnvioSeguimiento', 'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_Audit_EnvioSeguimiento;
GO

CREATE TRIGGER dbo.trg_Audit_EnvioSeguimiento
ON dbo.EnvioSeguimiento
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @accion VARCHAR(100);
    DECLARE @valoresAnteriores VARCHAR(MAX);
    DECLARE @valoresNuevos VARCHAR(MAX);
    DECLARE @filaId INT;

    IF EXISTS (SELECT * FROM inserted) AND EXISTS (SELECT * FROM deleted)
    BEGIN
        SET @accion = 'UPDATE';
        SELECT TOP 1 @filaId = CveEnvio FROM inserted;
        
        SET @valoresAnteriores = (
            SELECT CveEnvio, CveSolicitante, CveAtencion, ChkTipoEventoTaller, CveVacante, NoVacante, CveUserEnvio, CveConsejeroEnvio, CveConsejero, CveOcupacion, Folio, CveSolicitud, FechaEnvio, HoraEnvio, FechaSeg, HoraSeguimiento, Nombre, DescripcionEnvio, PuestoOfrecido, Colocado, FechaCol, HoraCol, Rechazado, FechaRechazo, HoraRechazo, Cancelado, FechaCancelado, HoraCancelado, Status, OrigenSegSol, OrigenSegVac, FechaOrigSol, HoraOrigSol, FechaOrigVac, HoraOrigVac, CveConsejeroSeg, CveConsejeroSegSol, PersonaSeg, TipoEnvio, ViaSeg, Bloqueo, CveConsejeroEnvio2, CveSolicitud2, CveConsejeroSeg2, CveConsejeroSegSol2, CveConsejeroCanceloUltimo, FechaCanceloUltimo, FechaRegistro, FechaEnvio_dt, FechaCol_dt, FechaRechazo_dt
            FROM deleted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
        
        SET @valoresNuevos = (
            SELECT CveEnvio, CveSolicitante, CveAtencion, ChkTipoEventoTaller, CveVacante, NoVacante, CveUserEnvio, CveConsejeroEnvio, CveConsejero, CveOcupacion, Folio, CveSolicitud, FechaEnvio, HoraEnvio, FechaSeg, HoraSeguimiento, Nombre, DescripcionEnvio, PuestoOfrecido, Colocado, FechaCol, HoraCol, Rechazado, FechaRechazo, HoraRechazo, Cancelado, FechaCancelado, HoraCancelado, Status, OrigenSegSol, OrigenSegVac, FechaOrigSol, HoraOrigSol, FechaOrigVac, HoraOrigVac, CveConsejeroSeg, CveConsejeroSegSol, PersonaSeg, TipoEnvio, ViaSeg, Bloqueo, CveConsejeroEnvio2, CveSolicitud2, CveConsejeroSeg2, CveConsejeroSegSol2, CveConsejeroCanceloUltimo, FechaCanceloUltimo, FechaRegistro, FechaEnvio_dt, FechaCol_dt, FechaRechazo_dt
            FROM inserted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END
    ELSE IF EXISTS (SELECT * FROM inserted)
    BEGIN
        SET @accion = 'INSERT';
        SELECT TOP 1 @filaId = CveEnvio FROM inserted;
        
        SET @valoresNuevos = (
            SELECT CveEnvio, CveSolicitante, CveAtencion, ChkTipoEventoTaller, CveVacante, NoVacante, CveUserEnvio, CveConsejeroEnvio, CveConsejero, CveOcupacion, Folio, CveSolicitud, FechaEnvio, HoraEnvio, FechaSeg, HoraSeguimiento, Nombre, DescripcionEnvio, PuestoOfrecido, Colocado, FechaCol, HoraCol, Rechazado, FechaRechazo, HoraRechazo, Cancelado, FechaCancelado, HoraCancelado, Status, OrigenSegSol, OrigenSegVac, FechaOrigSol, HoraOrigSol, FechaOrigVac, HoraOrigVac, CveConsejeroSeg, CveConsejeroSegSol, PersonaSeg, TipoEnvio, ViaSeg, Bloqueo, CveConsejeroEnvio2, CveSolicitud2, CveConsejeroSeg2, CveConsejeroSegSol2, CveConsejeroCanceloUltimo, FechaCanceloUltimo, FechaRegistro, FechaEnvio_dt, FechaCol_dt, FechaRechazo_dt
            FROM inserted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END
    ELSE IF EXISTS (SELECT * FROM deleted)
    BEGIN
        SET @accion = 'DELETE';
        SELECT TOP 1 @filaId = CveEnvio FROM deleted;
        
        SET @valoresAnteriores = (
            SELECT CveEnvio, CveSolicitante, CveAtencion, ChkTipoEventoTaller, CveVacante, NoVacante, CveUserEnvio, CveConsejeroEnvio, CveConsejero, CveOcupacion, Folio, CveSolicitud, FechaEnvio, HoraEnvio, FechaSeg, HoraSeguimiento, Nombre, DescripcionEnvio, PuestoOfrecido, Colocado, FechaCol, HoraCol, Rechazado, FechaRechazo, HoraRechazo, Cancelado, FechaCancelado, HoraCancelado, Status, OrigenSegSol, OrigenSegVac, FechaOrigSol, HoraOrigSol, FechaOrigVac, HoraOrigVac, CveConsejeroSeg, CveConsejeroSegSol, PersonaSeg, TipoEnvio, ViaSeg, Bloqueo, CveConsejeroEnvio2, CveSolicitud2, CveConsejeroSeg2, CveConsejeroSegSol2, CveConsejeroCanceloUltimo, FechaCanceloUltimo, FechaRegistro, FechaEnvio_dt, FechaCol_dt, FechaRechazo_dt
            FROM deleted
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );
    END

    INSERT INTO dbo.AuditLog (UsuarioId, UserType, Accion, Tabla, FilaId, ValoresAnteriores, ValoresNuevos)
    VALUES (NULL, 'INTERNAL', @accion, 'EnvioSeguimiento', @filaId, @valoresAnteriores, @valoresNuevos);
END;
GO
