using System;
using Microsoft.Data.SqlClient;

namespace TestDb
{
    class Program
    {
        static void Main(string[] args)
        {
            string connStr = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;";
            using (var conn = new SqlConnection(connStr))
            {
                try
                {
                    conn.Open();
                    var cmd = new SqlCommand("SELECT CveUnOperativa, Nombre FROM CatUnOperativa", conn);
                    var reader = cmd.ExecuteReader();
                    while(reader.Read()) {
                        Console.WriteLine($"ID: {reader[0]}, Nombre: {reader[1]}");
                    }
                    Console.WriteLine("Done.");
                }
                catch (Exception ex)
                {
                    Console.WriteLine("Error: " + ex.Message);
                }
            }
        }
    }
}
