USE [dbempleos]
GO

SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
-- =============================================
-- Description: SP para obtener los detalles de un solicitante, 
-- resolviendo Estado, Municipio y Colonia a través del Código Postal.
-- =============================================
CREATE PROCEDURE [dbo].[SP_GetSolicitanteDetail]
    @CveSolicitante int
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Datos Generales del Solicitante
    SELECT 
        s.CveSolicitante,
        s.Paterno, 
        s.Materno, 
        s.Nombre, 
        s.Fechanac, 
        s.Edad,
        s.Curp, 
        s.CveEstadoNac, 
        s.CveMunicipioNac, 
        s.Email, 
        s.Estatura,
        s.CvePresentaFisica, 
        s.CvePresentacion, 
        s.CveUbicacion, 
        s.CveSexo, 
        s.CveNacionalidad, 
        s.CvePaisOrigen, 
        s.CveSituacionMigratoria, 
        s.CveEdoCivil, 
        s.CveComplexion, 
        s.CveFacilPalabra, 
        
        -- Domicilio details from CP
        ISNULL(CAST(cp.c_Estado AS INT), s.CveEstado) AS CveEstado,
        ISNULL(CAST(cp.c_Municipio AS INT), s.CveMunicipio) AS CveMunicipio,
        
        s.CveLocalidad, 
        s.Direccion, 
        s.Localizacion, 
        s.Cp, 
        s.Telefono, 
        s.CveMedioLocalizacion, 
        s.Residencia, 
        s.CveTransporte, 
        s.CveCartilla, 
        s.CveLicenciaManejo, 
        s.Imss, 
        s.BajaImss, 
        s.Motocicleta, 
        s.CveEscolaridad, 
        s.FolioSiisne, 
        s.NSS, 
        s.CvePerfilamiento, 
        s.CveTipoAE, 
        s.CveGrupoAE,

        -- Requested additional fields
        s.CveEscuela, 
        s.CveCarreras, 
        s.Constancia, 
        s.Otrosestudios, 
        s.Habilidades, 
        s.Estactual, 
        s.Qestudia, 
        s.CveHorario, 
        s.Dejoest, 
        s.CvePorque, 
        s.Razondejoestudiar, 
        s.Sitrabaja, 
        s.CveSiTrab, 
        s.CveNoTrabaja, 
        s.CveOtroMedio, 
        s.Capacitacion, 
        s.Oficio, 
        s.CveEspecialCap, 
        s.Recursos, 
        s.Radio, 
        s.Carteles, 
        s.Periodico, 
        s.TV, 
        s.OtroMedio, 
        s.Observacion, 
        s.Password, 
        s.Dependientes, 
        s.Mayores, 
        s.Menores, 
        s.Ingresomensual, 
        s.CveMatVivienda, 
        s.CveVivienda, 
        s.CveSostenEcono, 
        s.Otrosostenecono, 
        s.OtroVivienda, 
        s.RentaMensual,

        -- Resolved names from catalogs
        e.Nombre AS EstadoNombre,
        m.Descripcion AS MunicipioNombre,
        col.Nombre AS ColoniaNombre
        
    FROM [dbo].[Solicitante] s
    LEFT JOIN [dbo].[c_CP] cp ON CAST(s.Cp AS VARCHAR(50)) = cp.c_CP
    LEFT JOIN [dbo].[c_Estado] e ON cp.c_Estado = e.c_Estado
    LEFT JOIN [dbo].[c_Municipio] m ON cp.c_Municipio = m.c_Municipio AND cp.c_Estado = m.c_Estado
    LEFT JOIN [dbo].[c_Colonia] col ON CAST(s.Cp AS VARCHAR(20)) = col.c_CodigoPostal AND (s.Localizacion = col.Nombre OR s.Localizacion = col.c_Colonia)
    WHERE s.CveSolicitante = @CveSolicitante;

    -- 2. Discapacidades del Solicitante
    SELECT 
        a.CveDiscapacidad, 
        b.Descripcion 
    FROM [dbo].[DiscapacidadSol] a
    INNER JOIN [dbo].[CatDiscapacidad] b ON a.CveDiscapacidad = b.CveDiscapacidad 
    WHERE a.CveSolicitante = @CveSolicitante;

    -- 3. Limpieza de historial: Cierra solicitudes previas dejando solo la más reciente activa
    UPDATE [dbo].[Solicitudes]
    SET Estatus = 2, NotasCierre = ISNULL(NotasCierre, 'Cierre automático por limpieza de historial viejo')
    WHERE CveSolicitante = @CveSolicitante 
    AND Estatus = 1 
    AND CveSolicitud NOT IN (
        SELECT TOP 1 CveSolicitud 
        FROM [dbo].[Solicitudes] 
        WHERE CveSolicitante = @CveSolicitante 
        AND Estatus = 1 
        ORDER BY FechaSolicitud DESC, CveSolicitud DESC
    );

    -- 4. Cargar la Solicitud Activa (Top 1)
    SELECT TOP 1 *
    FROM [dbo].[Solicitudes]
    WHERE CveSolicitante = @CveSolicitante
    AND Estatus = 1
    ORDER BY FechaSolicitud DESC, CveSolicitud DESC;

END
GO
