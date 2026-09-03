USE [dbempleos]
GO
SELECT permission_name FROM fn_my_permissions(NULL, 'DATABASE');
GO
