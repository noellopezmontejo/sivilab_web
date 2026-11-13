SELECT COUNT(*) AS TotalPublicarBUE_1 FROM Solicitante WHERE PublicarBUE = 1;
GO
SELECT TOP 5 CveSolicitante, Nombre, Curp, PublicarBUE, FechaRegistro FROM Solicitante WHERE PublicarBUE = 1 ORDER BY CveSolicitante DESC;
GO
SELECT COUNT(*) AS TotalSolicitantesPendientes FROM Bue_Solicitantes_Pendientes;
GO
SELECT Id, IdBue, CURP, NombreCompleto, Estatus, FechaRecepcion FROM Bue_Solicitantes_Pendientes;
GO
