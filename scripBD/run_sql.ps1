param(
    [string]$scriptPath
)

if (-not $scriptPath -or -not (Test-Path $scriptPath)) {
    Write-Host "Uso: run_sql.ps1 -scriptPath <ruta_archivo.sql>" -ForegroundColor Yellow
    exit 1
}

$connStr = 'Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;Application Name=SivilabWeb;'

Write-Host "Leyendo script: $scriptPath" -ForegroundColor Cyan
$rawSql = Get-Content -Path $scriptPath -Raw -Encoding UTF8

# Separar por GO
$batches = [System.Text.RegularExpressions.Regex]::Split($rawSql, '^\s*GO\s*$', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase -bor [System.Text.RegularExpressions.RegexOptions]::Multiline)

$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
try {
    $conn.Open()
    Write-Host "Conexión a BD abierta exitosamente." -ForegroundColor Green
    $batchCount = 0

    foreach ($batch in $batches) {
        $trimmed = $batch.Trim()
        if ([string]::IsNullOrWhiteSpace($trimmed)) { continue }

        try {
            $cmd = $conn.CreateCommand()
            $cmd.CommandText = $trimmed
            $cmd.CommandTimeout = 120
            $cmd.ExecuteNonQuery() | Out-Null
            $batchCount++
        }
        catch {
            Write-Host "Error en lote #$batchCount : $($_.Exception.Message)" -ForegroundColor Red
            Write-Host "Contenido del lote fallido:" -ForegroundColor Yellow
            Write-Host $trimmed.Substring(0, [Math]::Min(300, $trimmed.Length))
            Write-Host "..."
            exit 2
        }
    }

    Write-Host "Script ejecutado con éxito ($batchCount lotes procesados)." -ForegroundColor Green
}
catch {
    Write-Host "Error general: $($_.Exception.Message)" -ForegroundColor Red
    exit 2
}
finally {
    if ($conn.State -eq 'Open') {
        $conn.Close()
    }
}
