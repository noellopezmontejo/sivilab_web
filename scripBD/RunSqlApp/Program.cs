using System;
using System.IO;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;

class Program
{
    static void Main()
    {
        string connectionString = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;Application Name=SivilabWeb;";
        string script = File.ReadAllText(@"d:\2026\VisualCode\SivilabWeb\scripBD\sprint40_buscar_buscadores.sql");
        string[] batches = Regex.Split(script, @"^\s*GO\s*$", RegexOptions.IgnoreCase | RegexOptions.Multiline);
        
        using (SqlConnection conn = new SqlConnection(connectionString))
        {
            conn.Open();
            foreach (var batch in batches)
            {
                if (string.IsNullOrWhiteSpace(batch)) continue;
                using (SqlCommand cmd = new SqlCommand(batch, conn))
                {
                    cmd.ExecuteNonQuery();
                }
            }
        }
        Console.WriteLine("SQL Executed Successfully.");
    }
}
