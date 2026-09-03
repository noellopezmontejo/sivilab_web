using System;
using System.Data;
using Microsoft.Data.SqlClient;

class Program {
    static void Main() {
        string connStr = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;";
        using (var conn = new SqlConnection(connStr)) {
            conn.Open();
            using (var cmd = new SqlCommand("sp_GuardarSeguimientoCandidato", conn)) {
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@p0", 123);
                cmd.Parameters.AddWithValue("@p1", 456);
                cmd.Parameters.AddWithValue("@p2", 789);
                cmd.Parameters.AddWithValue("@p3", "Cancelado");
                cmd.Parameters.AddWithValue("@p4", DateTime.Now.ToString("yyyy-MM-dd"));
                cmd.Parameters.AddWithValue("@p5", DateTime.Now.ToString("HH:mm:ss"));
                cmd.Parameters.AddWithValue("@p6", "Opción: Cancelado | Vía: Vía Telefónica Solicitante | Obs: CANCELADO POR PRUEBA");
                cmd.Parameters.AddWithValue("@p7", "");
                cmd.Parameters.AddWithValue("@p8", 1);
                cmd.Parameters.AddWithValue("@p9", 1);
                cmd.Parameters.AddWithValue("@p10", 1);
                cmd.Parameters.AddWithValue("@p11", "CONSEJERO DE EMPLEO");
                cmd.Parameters.AddWithValue("@p12", "");
                try {
                    cmd.ExecuteNonQuery();
                    Console.WriteLine("Success");
                } catch (SqlException ex) {
                    Console.WriteLine("Error: " + ex.Message);
                    foreach (SqlError err in ex.Errors) {
                        Console.WriteLine($"Line: {err.LineNumber}, Proc: {err.Procedure}, Msg: {err.Message}");
                    }
                }
            }
        }
    }
}
