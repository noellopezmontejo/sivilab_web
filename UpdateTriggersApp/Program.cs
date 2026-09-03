using System;
using Microsoft.Data.SqlClient;

namespace UpdateTriggersApp
{
    class Program
    {
        static void Main(string[] args)
        {
            string connectionString = "Server=201.98.76.220;integrated security=false;DataBase=dbempleos;Connect Timeout=30;User Id=empleos;Password=TRr3$}2J47Xpc_=};TrustServerCertificate=True;Application Name=SivilabWeb;";
            using (var conn = new SqlConnection(connectionString))
            {
                conn.Open();

                string alterSp = @"
ALTER PROCEDURE dbo.sp_GuardarSeguimientoCandidato_Test
AS
BEGIN
    SELECT 1;
END;
";

                using (var cmd = new SqlCommand("CREATE PROCEDURE dbo.sp_GuardarSeguimientoCandidato_Test AS BEGIN SELECT 1; END;", conn)) {
                    try { cmd.ExecuteNonQuery(); Console.WriteLine("Created successfully."); }
                    catch (Exception ex) { Console.WriteLine("Create error: " + ex.Message); }
                }

                using (var cmd = new SqlCommand(alterSp, conn)) {
                    try { cmd.ExecuteNonQuery(); Console.WriteLine("Altered successfully."); }
                    catch (Exception ex) { Console.WriteLine("Alter error: " + ex.Message); }
                }

                using (var cmd = new SqlCommand("DROP PROCEDURE dbo.sp_GuardarSeguimientoCandidato_Test", conn)) {
                    try { cmd.ExecuteNonQuery(); Console.WriteLine("Dropped successfully."); }
                    catch (Exception ex) { Console.WriteLine("Drop error: " + ex.Message); }
                }
            }
        }
    }
}
