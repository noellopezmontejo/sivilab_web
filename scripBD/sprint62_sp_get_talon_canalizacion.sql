-- =============================================
-- Script: sprint62_sp_get_talon_canalizacion.sql
-- Descripción: Stored Procedure para obtener los datos del Talón de Postulación / Canalización.
--              Aplica la regla de jerarquía: si la postulación fue generada por un Apoyo de Consejero
--              (IdRol = 6 o Role = 'Apoyo_Consejero'), la firma / nombre del Consejero responsable
--              corresponde al Consejero Titular (Supervisor) al que está subordinado.
-- =============================================

CREATE OR ALTER PROCEDURE [dbo].[sp_GetTalonCanalizacion]
    @CveEnvio INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        es.CveEnvio,
        CONCAT(RTRIM(s.Nombre), ' ', RTRIM(s.Paterno), ' ', ISNULL(RTRIM(s.Materno), '')) AS CandidatoNombre,
        ISNULL(v.PuestoOfrecido, 'PUESTO CONFIDENCIAL') AS Puesto,
        'POST-' + CAST(es.CveSolicitante AS VARCHAR) + '-' + CAST(es.CveVacante AS VARCHAR) AS Folio,
        ISNULL(e.Nombre, 'Empresa Confidencial') AS EmpresaNombre,
        LTRIM(RTRIM(ISNULL(e.Direccion, '') + CASE WHEN e.NumExterior IS NOT NULL AND e.NumExterior != '' THEN ', ' + e.NumExterior ELSE '' END)) AS EmpresaDireccion,
        e.Telefono AS EmpresaTelefono,
        e.Email AS EmpresaEmail,
        ISNULL(un.Nombre, 'UNIDAD DE ENLACE TUXTLA GUTIERREZ') AS UnidadEnlace,
        CASE 
            WHEN (uEnv.IdRol = 6 OR uEnv.Rol LIKE '%Apoyo%' OR awEnv.Role = 'Apoyo_Consejero') AND uSup.CveUser IS NOT NULL THEN
                COALESCE(
                    NULLIF(LTRIM(RTRIM(uSup.Nombre)), ''),
                    NULLIF(LTRIM(RTRIM(ISNULL(awSup.Nombre, '') + ' ' + ISNULL(awSup.Paterrno, '') + ' ' + ISNULL(awSup.Materno, ''))), ''),
                    uSup.user_name
                )
            ELSE
                COALESCE(
                    NULLIF(LTRIM(RTRIM(uEnv.Nombre)), ''),
                    NULLIF(LTRIM(RTRIM(ISNULL(awEnv.Nombre, '') + ' ' + ISNULL(awEnv.Paterrno, '') + ' ' + ISNULL(awEnv.Materno, ''))), ''),
                    uEnv.user_name,
                    'CONSEJERO DE EMPLEO'
                )
        END AS ConsejeroNombre
    FROM EnvioSeguimiento es
    LEFT JOIN Solicitante s ON es.CveSolicitante = s.CveSolicitante
    LEFT JOIN Vacantes v ON es.CveVacante = v.CveVacante
    LEFT JOIN CatEmpresa e ON v.CveEmpresa = e.CveEmpresa
    LEFT JOIN Users uEnv ON (es.CveUserEnvio = uEnv.CveUser OR es.CveConsejeroEnvio2 = uEnv.CveUser OR es.CveConsejeroEnvio = uEnv.user_name)
    LEFT JOIN Acceso_Web awEnv ON uEnv.user_name = awEnv.UserName
    LEFT JOIN Users uSup ON uEnv.CveConsejero = uSup.CveUser
    LEFT JOIN Acceso_Web awSup ON uSup.user_name = awSup.UserName
    LEFT JOIN CatUnOperativa un ON un.CveUnOperativa = COALESCE(uSup.CveUnOperativa, uEnv.CveUnOperativa)
    WHERE es.CveEnvio = @CveEnvio;
END
GO
