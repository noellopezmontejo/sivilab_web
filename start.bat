@echo off
title SIVILAB - Lanzador del Sistema Bolsa de Trabajo
color 0B

echo =====================================================================
echo    SIVILAB - SISTEMA PREMIUM DE BOLSA DE TRABAJO Y CONSEJERIA
echo =====================================================================
echo.
echo Levantando servidores de desarrollo...
echo.

echo Cerrando procesos anteriores en puertos 5128 y 5173...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5128 " ^| findstr "LISTENING"') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5173 " ^| findstr "LISTENING"') do taskkill /f /pid %%a >nul 2>&1
echo.

:: Lanzar el backend en una ventana nueva
echo [1/2] Iniciando Servidor API Backend (Puerto 5128)...
start "SIVILAB - API Backend" cmd /k "dotnet run --project backend-net\Sivilab.WebApi\Sivilab.WebApi.csproj --launch-profile http"

:: Lanzar el frontend en una ventana nueva
echo [2/2] Iniciando Servidor Frontend React+Vite (Puerto 5173)...
start "SIVILAB - Frontend React" cmd /k "cd frontend && npm run dev"

echo.
echo =====================================================================
echo ✓ Servidores iniciados en ventanas de comandos separadas.
echo.
echo  - Frontend: http://localhost:5173
echo  - Backend:  http://localhost:5128
echo.
echo Presione cualquier tecla para salir de este lanzador (los servidores
echo continuaran ejecutandose en sus respectivas ventanas).
echo =====================================================================
pause > nul
