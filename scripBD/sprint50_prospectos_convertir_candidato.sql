USE dbempleos;
GO

-- =============================================
-- Author:      Antigravity
-- Create date: 2026-10-20
-- Description: Actualiza sp_ObtenerProspectos para incluir IdBuscadorConvertido y campos de dirección
-- =============================================
CREATE OR ALTER PROCEDURE [dbo].[sp_ObtenerProspectos]
	@IdConsejeroAsignado int = NULL,
	@SoloActivos bit = 1
AS
BEGIN
	SET NOCOUNT ON;

	SELECT 
		p.IdProspecto,
		p.Nombre,
		p.Apellidos,
		p.Telefono,
		p.Correo,
		p.FechaRegistro,
		p.IdBuscadorConvertido,
		p.CP,
		p.Estado,
		p.Municipio,
		p.Colonia,
		p.Pais,
		e.IdEstatusProspecto,
		e.Descripcion AS EstatusDescripcion,
		o.Descripcion AS OrigenDescripcion,
		p.NotasOrigen,
		(SELECT COUNT(*) FROM CallCenter_Interacciones i WHERE i.IdProspecto = p.IdProspecto) AS TotalIntentos,
		(SELECT TOP 1 FechaHora FROM CallCenter_Interacciones i WHERE i.IdProspecto = p.IdProspecto ORDER BY FechaHora DESC) AS UltimoIntento
	FROM CallCenter_Prospectos p
	INNER JOIN Cat_EstatusProspecto e ON p.IdEstatusProspecto = e.IdEstatusProspecto
	LEFT JOIN Cat_OrigenProspecto o ON p.IdOrigenProspecto = o.IdOrigenProspecto
	WHERE (@IdConsejeroAsignado IS NULL OR p.IdConsejeroAsignado = @IdConsejeroAsignado)
	  AND (
			@SoloActivos = 0 
			OR (@SoloActivos = 1 AND p.IdEstatusProspecto IN (1, 2, 3, 6))
	  )
	ORDER BY p.FechaRegistro DESC;
END
GO
