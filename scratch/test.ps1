$secret = 'SivilabSuperSecretSecurityKey2026!!!'
$header = @{alg='HS256';typ='JWT'} | ConvertTo-Json -Compress
$headerB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($header)).TrimEnd('=').Replace('+','-').Replace('/','_')

$payload = @{
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier' = '1'
    'UserType' = 'INTERNAL'
    exp = [DateTimeOffset]::UtcNow.AddHours(1).ToUnixTimeSeconds()
    iss = 'Sivilab'
    aud = 'SivilabPortal'
} | ConvertTo-Json -Compress
$payloadB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($payload)).TrimEnd('=').Replace('+','-').Replace('/','_')

$hmac = [System.Security.Cryptography.HMACSHA256]::new([System.Text.Encoding]::UTF8.GetBytes($secret))
$msg = $headerB64 + '.' + $payloadB64
$signature = $hmac.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($msg))
$signatureB64 = [Convert]::ToBase64String($signature).TrimEnd('=').Replace('+','-').Replace('/','_')

$token = $headerB64 + '.' + $payloadB64 + '.' + $signatureB64

try {
    $response = Invoke-RestMethod -Uri 'http://localhost:5128/api/empresas/vacantes/109374' -Headers @{Authorization=('Bearer ' + $token)}
    $response | ConvertTo-Json -Depth 10
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    if ($stream) {
        $reader = New-Object System.IO.StreamReader($stream)
        $reader.ReadToEnd()
    } else {
        $_.Exception.Message
    }
}
