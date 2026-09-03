$connectionString = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;"
$query = "SELECT TABLE_NAME, COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME IN ('DiscapacidadVac', 'MatchingScores')"

$connection = New-Object System.Data.SqlClient.SqlConnection($connectionString)
$command = New-Object System.Data.SqlClient.SqlCommand($query, $connection)

try {
    $connection.Open()
    $reader = $command.ExecuteReader()
    while ($reader.Read()) {
        Write-Output "$($reader['TABLE_NAME']) - $($reader['COLUMN_NAME'])"
    }
} finally {
    $connection.Close()
}
