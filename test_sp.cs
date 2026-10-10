using System;
using System.Data;
using Microsoft.Data.SqlClient;

class Program {
    static void Main() {
        var connStr = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;Application Name=SivilabWeb;";
        using var conn = new SqlConnection(connStr);
        conn.Open();
        var cmd = conn.CreateCommand();
        cmd.CommandText = "sp_obtener_usuario_por_email";
        cmd.CommandType = CommandType.StoredProcedure;
        cmd.Parameters.AddWithValue("@Email", "karen.altamirano90@unach.mx");
        using var reader = cmd.ExecuteReader();
        while (reader.Read()) {
            Console.WriteLine("UserId: " + reader["UserId"]);
        }
    }
}
