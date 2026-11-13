DECLARE @IdBuzon INT;
EXEC sp_Bue_RecibirSolicitante 
    @IdBue = 125000, 
    @CURP = 'SARJ660611HCSNBL02', 
    @NombreCompleto = 'JOEL (SIVILAB)', 
    @JsonData = '{"idSivilab":125000,"curp":"SARJ660611HCSNBL02","nombre":"JOEL","origen":"SIVILAB_BUET"}';
GO
SELECT Id, IdBue, CURP, NombreCompleto, Estatus, FechaRecepcion 
FROM Bue_Solicitantes_Pendientes 
ORDER BY Id DESC;
GO
