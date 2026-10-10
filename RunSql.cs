using System;
using Microsoft.Data.SqlClient;

class Program
{
    static void Main()
    {
        string cs = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3}2J47Xpc_=};TrustServerCertificate=True;";
        using (var con = new SqlConnection(cs))
        {
            con.Open();
            using (var cmd = new SqlCommand("SELECT TOP 10 CveEscuela, Descripcion, Abreviatura FROM CatEscuela WHERE Descripcion LIKE '%OTRA%'", con))
            {
                using (var r = cmd.ExecuteReader())
                {
                    while (r.Read())
                    {
                        Console.WriteLine($"{r[0]} | {r[1]} | {r[2]}");
                    }
                }
            }
        }
    }
}
