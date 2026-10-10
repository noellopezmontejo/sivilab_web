using System;
using System.Data.SqlClient;
using System.Threading.Tasks;

class Program
{
    static async Task Main(string[] args)
    {
        string connectionString = "Server=localhost;Database=dbempleos;Integrated Security=True;TrustServerCertificate=True;";
        using (var connection = new SqlConnection(connectionString))
        {
            await connection.OpenAsync();
            using (var command = new SqlCommand("SELECT IdRol, Nombre FROM CatRoles", connection))
            using (var reader = await command.ExecuteReaderAsync())
            {
                Console.WriteLine("Roles:");
                while (await reader.ReadAsync())
                {
                    Console.WriteLine($"{reader["IdRol"]}: '{reader["Nombre"]}'");
                }
            }

            using (var command = new SqlCommand("SELECT CveUser, UserName, Nombre, IdRol FROM Users WHERE Nombre LIKE '%Noel%' OR UserName LIKE '%Noel%' OR UserName LIKE '%Call%'", connection))
            using (var reader = await command.ExecuteReaderAsync())
            {
                Console.WriteLine("\nUsuarios:");
                while (await reader.ReadAsync())
                {
                    Console.WriteLine($"CveUser: {reader["CveUser"]}, UserName: {reader["UserName"]}, Nombre: {reader["Nombre"]}, IdRol: {reader["IdRol"]}");
                }
            }
        }
    }
}
