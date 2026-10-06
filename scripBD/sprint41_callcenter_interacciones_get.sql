IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[sp_ObtenerInteraccionesProspecto]') AND type in (N'P', N'PC'))
DROP PROCEDURE [dbo].[sp_ObtenerInteraccionesProspecto]
GO

CREATE PROCEDURE [dbo].[sp_ObtenerInteraccionesProspecto]
	@IdProspecto INT
AS
BEGIN
	SET NOCOUNT ON;
	
	SELECT 
		i.IdInteraccion,
		i.IdProspecto,
		i.IdConsejero,
		COALESCE(u.Nombre, u.user_name, 'Call Center') AS NombreConsejero,
		i.IdResultadoInteraccion,
		r.Descripcion AS ResultadoDescripcion,
		i.Observaciones,
		i.FechaHora
	FROM CallCenter_Interacciones i
	INNER JOIN Cat_ResultadoInteraccion r ON i.IdResultadoInteraccion = r.IdResultadoInteraccion
	LEFT JOIN Users u ON i.IdConsejero = u.CveUser
	WHERE i.IdProspecto = @IdProspecto
	ORDER BY i.FechaHora DESC;
END
GO
