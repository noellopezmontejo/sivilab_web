using System;
using System.Data;
using Microsoft.Data.SqlClient;

class Program {
    static void Main() {
        string connStr = @"Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3}2J47Xpc_=};TrustServerCertificate=True;Application Name=SivilabWeb;";
        connStr = connStr.Replace("}", "$}");
        string sql = @"
            SELECT 
                u.CveUser,
                u.Nombre,
                u.user_name,
                a.UserName as aUserName,
                o.CveUnOperativa,
                o.UnOperativa
            FROM Users u
            LEFT JOIN Acceso_Web a ON u.user_name = a.UserName
            LEFT JOIN CatUnOperativa o ON u.CveUnOperativa = o.CveUnOperativa
            WHERE u.Activo = 1 
              AND o.UnOperativa LIKE '%CENTRAL%'
        ";
        using (var conn = new SqlConnection(connStr)) {
            conn.Open();
            using (var cmd = new SqlCommand(sql, conn)) {
                using (var reader = cmd.ExecuteReader()) {
                    while(reader.Read()) {
                        Console.WriteLine($"CveUser: {reader["CveUser"]}, aUserName: {reader["aUserName"]}");
                    }
                }
            }
        }
    }
}
