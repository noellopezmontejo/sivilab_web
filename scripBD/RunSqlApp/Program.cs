using System;
using System.IO;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;

class Program
{
    static void Main(string[] args)
    {
        string connectionString = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;Application Name=SivilabWeb;";
        string scriptPath = args.Length > 0 ? args[0] : @"d:\2026\VisualCode\SivilabWeb\scripBD\sprint49_modulo_notificaciones.sql";
        Console.WriteLine($"Executing: {scriptPath}");
        string script = File.ReadAllText(scriptPath);
        string[] batches = Regex.Split(script, @"^\s*GO\s*$", RegexOptions.IgnoreCase | RegexOptions.Multiline);
        
        using (SqlConnection conn = new SqlConnection(connectionString))
        {
            conn.Open();
            int idx = 0;
            foreach (var batch in batches)
            {
                idx++;
                if (string.IsNullOrWhiteSpace(batch)) continue;
                using (SqlCommand cmd = new SqlCommand(batch, conn))
                {
                    try
                    {
                        using (var reader = cmd.ExecuteReader())
                        {
                            do
                            {
                                while (reader.Read())
                                {
                                    for (int i = 0; i < reader.FieldCount; i++)
                                    {
                                        Console.Write($"{reader.GetName(i)}: {reader[i]} | ");
                                    }
                                    Console.WriteLine();
                                }
                            } while (reader.NextResult());
                        }
                    }
                    catch (SqlException ex)
                    {
                        Console.WriteLine($"[Error in batch #{idx}]: {ex.Message}");
                        throw;
                    }
                }
            }
        }
        Console.WriteLine("SQL Executed Successfully.");
    }
}
