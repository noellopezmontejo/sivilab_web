USE [dbempleos]
GO
EXEC sp_help 'CatGrupoAE';
EXEC sp_help 'CatTipoAE';
EXEC sp_help 'CatDiscapacidad';
EXEC sp_help 'DiscapacidadSol';

SELECT TOP 10 * FROM CatGrupoAE;
SELECT TOP 10 * FROM CatTipoAE;
SELECT TOP 10 * FROM CatDiscapacidad;
SELECT TOP 10 * FROM DiscapacidadSol;
GO
