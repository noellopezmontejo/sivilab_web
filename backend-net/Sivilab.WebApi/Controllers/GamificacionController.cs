using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    // [Authorize]
    public class GamificacionController : ControllerBase
    {
        private readonly SivilabDbContext _context;
        private readonly IConfiguration _configuration;

        public GamificacionController(SivilabDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        private string GetNivel(int puntos)
        {
            if (puntos >= 1000) return "Platino";
            if (puntos >= 500) return "Oro";
            if (puntos >= 200) return "Plata";
            return "Bronce";
        }

        [HttpGet("me")]
        public async Task<IActionResult> GetMyProfile()
        {
            var username = User.Identity?.Name;
            if (string.IsNullOrEmpty(username))
            {
                return Unauthorized();
            }

            try
            {
                using (var command = _context.Database.GetDbConnection().CreateCommand())
                {
                    command.CommandText = "[dbo].[sp_GetConsejeroGamification]";
                    command.CommandType = CommandType.StoredProcedure;

                    var param = command.CreateParameter();
                    param.ParameterName = "@Username";
                    param.Value = username;
                    command.Parameters.Add(param);

                    if (command.Connection.State != ConnectionState.Open)
                    {
                        await command.Connection.OpenAsync();
                    }

                    using (var reader = await command.ExecuteReaderAsync())
                    {
                        if (await reader.ReadAsync())
                        {
                            var profile = new
                            {
                                PuntosActuales = reader.GetInt32(0),
                                NivelActual = reader.GetString(1),
                                Atenciones = reader.GetInt32(2),
                                Vinculaciones = reader.GetInt32(3),
                                Colocaciones = reader.GetInt32(4),
                                ExpedientesPerfectos = reader.GetInt32(5),
                                BadgeFrancotirador = reader.GetBoolean(6),
                                BadgePerfilador = reader.GetBoolean(7)
                            };
                            return Ok(profile);
                        }
                        else
                        {
                            return NotFound(new { error = "No se encontraron datos de gamificación para el usuario." });
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al obtener perfil de gamificación", details = ex.Message });
            }
        }

        [HttpGet("leaderboard")]
        public async Task<IActionResult> GetLeaderboard()
        {
            int? cveUnOperativa = null;
            var claim = User.Claims.FirstOrDefault(c => c.Type == "CveUnOperativa");
            if (claim != null && int.TryParse(claim.Value, out int parsed))
            {
                cveUnOperativa = parsed;
            }

            if (!cveUnOperativa.HasValue)
            {
                return Ok(new List<object>());
            }

            try
            {
                var leaderboard = new List<object>();

                using (var command = _context.Database.GetDbConnection().CreateCommand())
                {
                    command.CommandText = "[dbo].[sp_GetOficinaLeaderboard]";
                    command.CommandType = CommandType.StoredProcedure;

                    var param = command.CreateParameter();
                    param.ParameterName = "@CveUnOperativa";
                    param.Value = cveUnOperativa.Value;
                    command.Parameters.Add(param);

                    if (command.Connection.State != ConnectionState.Open)
                    {
                        await command.Connection.OpenAsync();
                    }

                    using (var reader = await command.ExecuteReaderAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            leaderboard.Add(new
                            {
                                Username = reader.GetString(0),
                                Nombre = reader.GetString(1),
                                PuntosTotales = reader.GetInt32(2)
                            });
                        }
                    }
                }

                return Ok(leaderboard);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error al obtener el tablero de líderes", details = ex.Message });
            }
        }

        [HttpGet("admin/consejeros")]
        public IActionResult GetAdminGamificacionStats([FromQuery] string? startDate, [FromQuery] string? endDate, [FromQuery] int? activo)
        {
            try
            {
                var connectionString = _configuration.GetConnectionString("DefaultConnection");
                using (SqlConnection con = new SqlConnection(connectionString))
                {
                    con.Open();
                    using (SqlCommand cmd = new SqlCommand("sp_GetAllConsejerosGamification", con))
                    {
                        cmd.CommandType = CommandType.StoredProcedure;
                        
                        DateTime now = DateTime.Now;

                        DateTime fStart;
                        if (!string.IsNullOrEmpty(startDate) && DateTime.TryParse(startDate, out DateTime parsedStart))
                        {
                            fStart = parsedStart.Date;
                        }
                        else
                        {
                            fStart = new DateTime(now.Year, now.Month, 1);
                        }

                        DateTime fEnd;
                        if (!string.IsNullOrEmpty(endDate) && DateTime.TryParse(endDate, out DateTime parsedEnd))
                        {
                            fEnd = parsedEnd.Date;
                        }
                        else
                        {
                            // Fin de mes completo para abarcar todas las citas del mes actual (ej. día 17, 31)
                            fEnd = new DateTime(now.Year, now.Month, DateTime.DaysInMonth(now.Year, now.Month));
                        }

                        cmd.Parameters.AddWithValue("@StartDate", fStart);
                        cmd.Parameters.AddWithValue("@EndDate", fEnd);
                            
                        if (activo.HasValue)
                            cmd.Parameters.AddWithValue("@Activo", activo.Value);
                        else
                            cmd.Parameters.AddWithValue("@Activo", DBNull.Value);

                        var result = new List<object>();

                        using (var reader = cmd.ExecuteReader())
                        {
                            while (reader.Read())
                            {
                                int puntosTotales = Convert.ToInt32(reader["PuntosTotales"]);
                                string nivelActual = GetNivel(puntosTotales);
                                
                                result.Add(new
                                {
                                    Username = reader["Username"].ToString(),
                                    Nombre = reader["Nombre"].ToString(),
                                    Oficina = reader["Oficina"].ToString(),
                                    PuntosTotales = puntosTotales,
                                    NivelActual = nivelActual,
                                    Atenciones = Convert.ToInt32(reader["Atenciones"]),
                                    Vinculaciones = Convert.ToInt32(reader["Vinculaciones"]),
                                    Colocaciones = Convert.ToInt32(reader["Colocaciones"]),
                                    ExpedientesPerfectos = Convert.ToInt32(reader["ExpedientesPerfectos"]),
                                    BadgeFrancotirador = Convert.ToInt32(reader["Colocaciones"]) >= 5,
                                    BadgePerfilador = Convert.ToInt32(reader["ExpedientesPerfectos"]) >= 10,
                                    Activo = reader["Activo"] != DBNull.Value && Convert.ToInt32(reader["Activo"]) == 1
                                });
                            }
                        }
                        return Ok(result);
                    }
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al obtener las estadísticas globales.", error = ex.Message });
            }
        }
    }
}
