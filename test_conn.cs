using System;
using System.Data;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;

class Program {
    static async Task Main() {
        var connStr = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;";
        using var conn = new SqlConnection(connStr);
        await conn.OpenAsync();
        Console.WriteLine("First open ok");
        try {
            await conn.OpenAsync();
            Console.WriteLine("Second open ok");
        } catch (Exception ex) {
            Console.WriteLine("Error: " + ex.Message);
        }
    }
}
