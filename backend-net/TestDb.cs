using System;
using System.Data.SqlClient;

namespace TestDb
{
    class Program
    {
        static void Main(string[] args)
        {
            string connStr = "Server=localhost;Database=Sivilab;Integrated Security=True;TrustServerCertificate=True;";
            using (var conn = new SqlConnection(connStr))
            {
                conn.Open();
                try
                {
                    var cmd = new SqlCommand("SELECT TOP 1 CveUnOperativa FROM Vacantes", conn);
                    var reader = cmd.ExecuteReader();
                    Console.WriteLine("Column CveUnOperativa exists in Vacantes!");
                }
                catch (Exception ex)
                {
                    Console.WriteLine("Error: " + ex.Message);
                }
            }
        }
    }
}
