using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Services;
using System;
using System.Threading.Tasks;

namespace Sivilab.WebApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ConfiguracionController : ControllerBase
    {
        private readonly ConfiguracionUIService _configService;
        private readonly Sivilab.Infrastructure.Data.SivilabDbContext _context;

        public ConfiguracionController(ConfiguracionUIService configService, Sivilab.Infrastructure.Data.SivilabDbContext context)
        {
            _configService = configService;
            _context = context;
        }

        [HttpGet("mensaje-postulacion")]
        public async Task<IActionResult> GetMensajePostulacion()
        {
            var config = await _configService.ObtenerConfiguracionAsync();
            return Ok(config);
        }

        [Authorize]
        [HttpPut("mensaje-postulacion")]
        public async Task<IActionResult> UpdateMensajePostulacion([FromBody] UpdateConfigRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.MensajePostulacion))
            {
                return BadRequest("El mensaje no puede estar vacío.");
            }

            var config = new ConfiguracionUIModel 
            { 
                MensajePostulacion = request.MensajePostulacion,
                HabilitarPostulacion = request.HabilitarPostulacion
            };
            
            await _configService.GuardarConfiguracionAsync(config);
            return Ok(new { success = true, config = config });
        }

        [HttpGet("sistema/modo-demo")]
        public async Task<IActionResult> GetModoDemo()
        {
            try
            {
                var isDemo = false;
                using (var conn = _context.Database.GetDbConnection())
                {
                    await conn.OpenAsync();
                    using (var cmd = conn.CreateCommand())
                    {
                        cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Obtener";
                        cmd.CommandType = System.Data.CommandType.StoredProcedure;
                        var pClave = cmd.CreateParameter();
                        pClave.ParameterName = "@Clave";
                        pClave.Value = "MODO_DEMO_CORREO";
                        cmd.Parameters.Add(pClave);

                        var result = await cmd.ExecuteScalarAsync();
                        if (result != null && result != DBNull.Value)
                        {
                            isDemo = result.ToString() == "1" || result.ToString().ToLower() == "true";
                        }
                    }
                }
                return Ok(new { modoDemo = isDemo });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [Authorize]
        [HttpPost("sistema/modo-demo")]
        public async Task<IActionResult> SetModoDemo([FromBody] System.Collections.Generic.Dictionary<string, bool> request)
        {
            if (!request.ContainsKey("modoDemo")) return BadRequest("Falta modoDemo");
            var isDemo = request["modoDemo"] ? "1" : "0";

            try
            {
                using (var conn = _context.Database.GetDbConnection())
                {
                    await conn.OpenAsync();
                    using (var cmd = conn.CreateCommand())
                    {
                        cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Actualizar";
                        cmd.CommandType = System.Data.CommandType.StoredProcedure;

                        var pClave = cmd.CreateParameter();
                        pClave.ParameterName = "@Clave";
                        pClave.Value = "MODO_DEMO_CORREO";
                        cmd.Parameters.Add(pClave);

                        var pValor = cmd.CreateParameter();
                        pValor.ParameterName = "@Valor";
                        pValor.Value = isDemo;
                        cmd.Parameters.Add(pValor);

                        await cmd.ExecuteNonQueryAsync();
                    }
                }
                return Ok(new { success = true });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [HttpGet("pdf-encabezado")]
        public async Task<IActionResult> GetPdfHeaders()
        {
            try
            {
                var headers = new System.Collections.Generic.Dictionary<string, string>
                {
                    { "secretaria", "" },
                    { "dependencia", "" },
                    { "direccion", "" },
                    { "formatoAtencionParrafo", "" }
                };

                using (var conn = _context.Database.GetDbConnection())
                {
                    await conn.OpenAsync();
                    
                    var keys = new[] { 
                        new { DbKey = "PDF_SECRETARIA", DictKey = "secretaria" },
                        new { DbKey = "PDF_DEPENDENCIA", DictKey = "dependencia" },
                        new { DbKey = "PDF_DIRECCION", DictKey = "direccion" },
                        new { DbKey = "FORMATO_ATENCION_PARRAFO", DictKey = "formatoAtencionParrafo" }
                    };

                    foreach (var k in keys)
                    {
                        using (var cmd = conn.CreateCommand())
                        {
                            cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Obtener";
                            cmd.CommandType = System.Data.CommandType.StoredProcedure;
                            var pClave = cmd.CreateParameter();
                            pClave.ParameterName = "@Clave";
                            pClave.Value = k.DbKey;
                            cmd.Parameters.Add(pClave);

                            var result = await cmd.ExecuteScalarAsync();
                            if (result != null && result != DBNull.Value)
                            {
                                headers[k.DictKey] = result.ToString();
                            }
                        }
                    }
                }
                return Ok(headers);
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [Authorize]
        [HttpPost("pdf-encabezado")]
        public async Task<IActionResult> SetPdfHeaders([FromBody] System.Collections.Generic.Dictionary<string, string> request)
        {
            try
            {
                using (var conn = _context.Database.GetDbConnection())
                {
                    await conn.OpenAsync();
                    
                    var keys = new[] { 
                        new { DbKey = "PDF_SECRETARIA", DictKey = "secretaria" },
                        new { DbKey = "PDF_DEPENDENCIA", DictKey = "dependencia" },
                        new { DbKey = "PDF_DIRECCION", DictKey = "direccion" },
                        new { DbKey = "FORMATO_ATENCION_PARRAFO", DictKey = "formatoAtencionParrafo" }
                    };

                    foreach (var k in keys)
                    {
                        if (request.ContainsKey(k.DictKey))
                        {
                            using (var cmd = conn.CreateCommand())
                            {
                                cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Actualizar";
                                cmd.CommandType = System.Data.CommandType.StoredProcedure;

                                var pClave = cmd.CreateParameter();
                                pClave.ParameterName = "@Clave";
                                pClave.Value = k.DbKey;
                                cmd.Parameters.Add(pClave);

                                var pValor = cmd.CreateParameter();
                                pValor.ParameterName = "@Valor";
                                pValor.Value = request[k.DictKey] ?? "";
                                cmd.Parameters.Add(pValor);

                                await cmd.ExecuteNonQueryAsync();
                            }
                        }
                    }
                }
                return Ok(new { success = true });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [HttpGet("formato-atencion")]
        public async Task<IActionResult> GetFormatoAtencionConfig()
        {
            try
            {
                var result = new System.Collections.Generic.Dictionary<string, string>
                {
                    { "secretaria", "" },
                    { "dependencia", "" },
                    { "direccion", "" },
                    { "parrafo", "" }
                };

                using (var conn = _context.Database.GetDbConnection())
                {
                    await conn.OpenAsync();
                    var keys = new[] {
                        new { DbKey = "PDF_SECRETARIA", DictKey = "secretaria" },
                        new { DbKey = "PDF_DEPENDENCIA", DictKey = "dependencia" },
                        new { DbKey = "PDF_DIRECCION", DictKey = "direccion" },
                        new { DbKey = "FORMATO_ATENCION_PARRAFO", DictKey = "parrafo" }
                    };

                    foreach (var k in keys)
                    {
                        using (var cmd = conn.CreateCommand())
                        {
                            cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Obtener";
                            cmd.CommandType = System.Data.CommandType.StoredProcedure;
                            var pClave = cmd.CreateParameter();
                            pClave.ParameterName = "@Clave";
                            pClave.Value = k.DbKey;
                            cmd.Parameters.Add(pClave);

                            var val = await cmd.ExecuteScalarAsync();
                            if (val != null && val != DBNull.Value)
                            {
                                result[k.DictKey] = val.ToString() ?? "";
                            }
                        }
                    }
                }

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [Authorize]
        [HttpPost("formato-atencion")]
        public async Task<IActionResult> SetFormatoAtencionConfig([FromBody] System.Collections.Generic.Dictionary<string, string> request)
        {
            try
            {
                using (var conn = _context.Database.GetDbConnection())
                {
                    await conn.OpenAsync();
                    var keys = new[] {
                        new { DbKey = "PDF_SECRETARIA", DictKey = "secretaria" },
                        new { DbKey = "PDF_DEPENDENCIA", DictKey = "dependencia" },
                        new { DbKey = "PDF_DIRECCION", DictKey = "direccion" },
                        new { DbKey = "FORMATO_ATENCION_PARRAFO", DictKey = "parrafo" }
                    };

                    foreach (var k in keys)
                    {
                        if (request.ContainsKey(k.DictKey))
                        {
                            using (var cmd = conn.CreateCommand())
                            {
                                cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Actualizar";
                                cmd.CommandType = System.Data.CommandType.StoredProcedure;

                                var pClave = cmd.CreateParameter();
                                pClave.ParameterName = "@Clave";
                                pClave.Value = k.DbKey;
                                cmd.Parameters.Add(pClave);

                                var pValor = cmd.CreateParameter();
                                pValor.ParameterName = "@Valor";
                                pValor.Value = request[k.DictKey] ?? "";
                                cmd.Parameters.Add(pValor);

                                await cmd.ExecuteNonQueryAsync();
                            }
                        }
                    }
                }

                return Ok(new { success = true, message = "Configuración del formato de atención guardada exitosamente." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        private static async Task<decimal> LeerDatoClaveDecimalAsync(System.Data.Common.DbConnection conn, string clave, decimal valorPorDefecto)
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Obtener";
            cmd.CommandType = System.Data.CommandType.StoredProcedure;

            var pClave = cmd.CreateParameter();
            pClave.ParameterName = "@Clave";
            pClave.Value = clave;
            cmd.Parameters.Add(pClave);

            var result = await cmd.ExecuteScalarAsync();
            if (result != null && result != DBNull.Value &&
                decimal.TryParse(result.ToString(), System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out var parsed))
            {
                return parsed;
            }
            return valorPorDefecto;
        }

        private static async Task GuardarDatoClaveAsync(System.Data.Common.DbConnection conn, string clave, string valor)
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = "sp_Seguimiento_ConfiguracionSistema_Actualizar";
            cmd.CommandType = System.Data.CommandType.StoredProcedure;

            var pClave = cmd.CreateParameter();
            pClave.ParameterName = "@Clave";
            pClave.Value = clave;
            cmd.Parameters.Add(pClave);

            var pValor = cmd.CreateParameter();
            pValor.ParameterName = "@Valor";
            pValor.Value = valor;
            cmd.Parameters.Add(pValor);

            await cmd.ExecuteNonQueryAsync();
        }

        [HttpGet("datos-claves")]
        public async Task<IActionResult> GetDatosClaves()
        {
            try
            {
                using var conn = _context.Database.GetDbConnection();
                await conn.OpenAsync();

                var salarioRaw = await LeerDatoClaveDecimalAsync(conn, "SALARIO_MINIMO_MENSUAL", 7468m);
                var salarioMinimoMensual = salarioRaw > 0 ? salarioRaw : 7468m;

                var horasRaw = await LeerDatoClaveDecimalAsync(conn, "HORAS_MINIMAS_COLOCACION", 72m);
                var horasMinimasColocacion = horasRaw >= 0 ? horasRaw : 72m;

                return Ok(new { salarioMinimoMensual, horasMinimasColocacion });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [Authorize]
        [HttpPut("datos-claves")]
        public async Task<IActionResult> UpdateDatosClaves([FromBody] UpdateDatosClavesRequest request)
        {
            if (request == null || request.SalarioMinimoMensual <= 0)
            {
                return BadRequest(new { error = "El salario mínimo mensual debe ser mayor a 0." });
            }
            if (request.HorasMinimasColocacion < 0)
            {
                return BadRequest(new { error = "Las horas mínimas de colocación no pueden ser negativas." });
            }

            try
            {
                using var conn = _context.Database.GetDbConnection();
                await conn.OpenAsync();

                await GuardarDatoClaveAsync(conn, "SALARIO_MINIMO_MENSUAL", request.SalarioMinimoMensual.ToString(System.Globalization.CultureInfo.InvariantCulture));
                await GuardarDatoClaveAsync(conn, "HORAS_MINIMAS_COLOCACION", request.HorasMinimasColocacion.ToString(System.Globalization.CultureInfo.InvariantCulture));

                return Ok(new
                {
                    success = true,
                    salarioMinimoMensual = request.SalarioMinimoMensual,
                    horasMinimasColocacion = request.HorasMinimasColocacion
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }
    }

    public class UpdateDatosClavesRequest
    {
        public decimal SalarioMinimoMensual { get; set; }
        public decimal HorasMinimasColocacion { get; set; } = 72m;
    }

    public class UpdateConfigRequest
    {
        public string MensajePostulacion { get; set; } = string.Empty;
        public bool HabilitarPostulacion { get; set; } = true;
    }
}
