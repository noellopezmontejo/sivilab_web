@echo off
title Construyendo SIVILAB para Producci??n (IIS)
color 0A

echo =====================================================================
echo    SIVILAB - CONSTRUCCION PARA PRODUCCION (IIS)
echo =====================================================================
echo.

set DEPLOY_DIR=DEPLOY_READY
if exist %DEPLOY_DIR% (
    echo [0/3] Limpiando directorio de despliegue anterior...
    rmdir /s /q %DEPLOY_DIR%
)
mkdir %DEPLOY_DIR%
mkdir %DEPLOY_DIR%\Frontend
mkdir %DEPLOY_DIR%\Fronted
mkdir %DEPLOY_DIR%\Backend

echo.
echo [1/3] Compilando el Frontend (React/Vite)...
echo.
cd frontend
call npm install
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo ERROR: Ocurri?? un error al compilar el Frontend.
    pause
    exit /b %errorlevel%
)
xcopy dist\* ..\%DEPLOY_DIR%\Frontend\ /E /I /Y
xcopy dist\* ..\%DEPLOY_DIR%\Fronted\ /E /I /Y
cd ..

echo.
echo [2/3] Compilando el Backend (.NET API)...
echo.
cd backend-net
dotnet publish Sivilab.WebApi/Sivilab.WebApi.csproj -c Release -o ..\%DEPLOY_DIR%\Backend\
if %errorlevel% neq 0 (
    echo.
    echo ERROR: Ocurri?? un error al compilar el Backend.
    pause
    exit /b %errorlevel%
)

if exist Sivilab.WebApi\Data (
    xcopy Sivilab.WebApi\Data\* ..\%DEPLOY_DIR%\Backend\Data\ /E /I /Y >nul 2>&1
)
cd ..

echo.
echo [3/3] Finalizado.
echo.
echo =====================================================================
echo ??COMPILACI??N EXITOSA!
echo =====================================================================
echo.
echo Todos los archivos listos para IIS se encuentran en la carpeta:
echo   %CD%\%DEPLOY_DIR%
echo.
echo Siguientes pasos en el servidor IIS (empleos.chiapas.gob.mx):
echo 1. Crea la aplicacion base en IIS mapeada a DEPLOY_READY\Frontend con el alias "/sivilab"
echo 2. Convierte en sub-aplicacion la ruta "/sivilab/backend" y mapeala a DEPLOY_READY\Backend
echo 3. Asegurate de instalar ".NET Core Hosting Bundle" y "URL Rewrite"
echo.
pause
