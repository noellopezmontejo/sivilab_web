# start.ps1
# SIVILAB - Lanzador del Sistema Bolsa de Trabajo en PowerShell

Clear-Host
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "   SIVILAB - SISTEMA PREMIUM DE BOLSA DE TRABAJO" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Levantando servidores de desarrollo..." -ForegroundColor Yellow
Write-Host ""

Write-Host "Cerrando procesos anteriores en puertos 5128 y 5173..." -ForegroundColor Yellow
$ports = @(5128, 5173)
foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($connections) {
        foreach ($conn in $connections) {
            $pidToKill = $conn.OwningProcess
            if ($pidToKill) {
                Write-Host " Matando proceso con PID $pidToKill (Puerto $port)" -ForegroundColor Red
                Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
            }
        }
    }
}
Write-Host ""

# Lanzar el backend en una ventana nueva de PowerShell
Write-Host "[1/2] Iniciando Servidor API Backend (Puerto 5128)..." -ForegroundColor Gray
Start-Process powershell -ArgumentList "-NoExit", "-Command", "dotnet run --project backend-net\Sivilab.WebApi\Sivilab.WebApi.csproj --launch-profile 'http'"

# Lanzar el frontend en una ventana nueva de PowerShell
Write-Host "[2/2] Iniciando Servidor Frontend React+Vite (Puerto 5173)..." -ForegroundColor Gray
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host ""
Write-Host "==================================================" -ForegroundColor Green
Write-Host "Servidores iniciados en ventanas independientes." -ForegroundColor Green
Write-Host ""
Write-Host " - Frontend: http://localhost:5173" -ForegroundColor White
Write-Host " - Backend:  http://localhost:5128" -ForegroundColor White
Write-Host "==================================================" -ForegroundColor Green
