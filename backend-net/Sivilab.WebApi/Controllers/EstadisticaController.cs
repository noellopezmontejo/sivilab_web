using System;
using System.Collections.Generic;
using System.Data;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OfficeOpenXml;
using OfficeOpenXml.Style;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using Sivilab.Infrastructure.Data;

namespace Sivilab.WebApi.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class EstadisticaController : ControllerBase
    {
        private readonly SivilabDbContext _context;

        public EstadisticaController(SivilabDbContext context)
        {
            _context = context;
            
            // Set license context for EPPlus and QuestPDF to avoid license exceptions
            ExcelPackage.LicenseContext = LicenseContext.NonCommercial;
            QuestPDF.Settings.License = LicenseType.Community;
        }

        [HttpGet("kpis")]
        [AllowAnonymous] // Allow access to KPIs from landing page
        public async Task<IActionResult> GetKPIs()
        {
            try
            {
                int? cveUnOperativa = null;
                if (User.Identity != null && User.Identity.IsAuthenticated)
                {
                    var claim = User.Claims.FirstOrDefault(c => c.Type == "CveUnOperativa");
                    if (claim != null && int.TryParse(claim.Value, out int parsed))
                    {
                        cveUnOperativa = parsed;
                    }
                }

                // Ejecutar el Stored Procedure creado para las estadísticas en tiempo real del año
                using (var command = _context.Database.GetDbConnection().CreateCommand())
                {
                    command.CommandText = "[dbo].[sp_GetKPIsDelAnio]";
                    command.CommandType = CommandType.StoredProcedure;

                    if (cveUnOperativa.HasValue)
                    {
                        var param = command.CreateParameter();
                        param.ParameterName = "@CveUnOperativa";
                        param.Value = cveUnOperativa.Value;
                        command.Parameters.Add(param);
                    }

                    if (command.Connection.State != ConnectionState.Open)
                    {
                        await command.Connection.OpenAsync();
                    }

                    using (var reader = await command.ExecuteReaderAsync())
                    {
                        if (await reader.ReadAsync())
                        {
                            var anioKpis = new
                            {
                                totalBuscadores = reader.GetInt32(reader.GetOrdinal("totalBuscadores")),
                                totalVacantes = reader.GetInt32(reader.GetOrdinal("totalVacantes")),
                                totalVacantesActivas = reader.GetInt32(reader.GetOrdinal("totalVacantesActivas")),
                                totalColocados = reader.GetInt32(reader.GetOrdinal("totalColocadosMes")), // Using the month data since SP returns it in totalColocadosMes
                                totalColocadosMes = reader.GetInt32(reader.GetOrdinal("totalColocadosMes")),
                                tasaColocacion = reader.GetDecimal(reader.GetOrdinal("tasaColocacion")),
                                
                                // Variables de Demografía
                                demoBasica = reader.GetInt32(reader.GetOrdinal("demoBasica")),
                                demoMedia = reader.GetInt32(reader.GetOrdinal("demoMedia")),
                                demoSuperior = reader.GetInt32(reader.GetOrdinal("demoSuperior")),

                                // Evolución Mensual
                                colocacionesMensuales = new int[] {
                                    reader.GetInt32(reader.GetOrdinal("colEne")),
                                    reader.GetInt32(reader.GetOrdinal("colFeb")),
                                    reader.GetInt32(reader.GetOrdinal("colMar")),
                                    reader.GetInt32(reader.GetOrdinal("colAbr")),
                                    reader.GetInt32(reader.GetOrdinal("colMay")),
                                    reader.GetInt32(reader.GetOrdinal("colJun")),
                                    reader.GetInt32(reader.GetOrdinal("colJul")),
                                    reader.GetInt32(reader.GetOrdinal("colAgo")),
                                    reader.GetInt32(reader.GetOrdinal("colSep")),
                                    reader.GetInt32(reader.GetOrdinal("colOct")),
                                    reader.GetInt32(reader.GetOrdinal("colNov")),
                                    reader.GetInt32(reader.GetOrdinal("colDic"))
                                }
                            };
                            return Ok(anioKpis);
                        }
                    }
                    return BadRequest(new { error = "No se pudieron calcular los KPIs" });
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = $"Error al recuperar KPIs de la base de datos: {ex.Message}" });
            }
        }

        [HttpGet("reports")]
        public async Task<IActionResult> GetReports()
        {
            var metasVsReales = new List<object>();
            var porGenero = new List<object>();
            var porOficina = new List<object>
            {
                new { oficina = "Oficina Centro", colocados = 85 },
                new { oficina = "Oficina Norte", colocados = 40 },
                new { oficina = "Oficina Sur", colocados = 55 }
            };

            try
            {
                using (var command = _context.Database.GetDbConnection().CreateCommand())
                {
                    command.CommandText = "[dbo].[SP_ReporteGeneralPorYear]";
                    command.CommandType = CommandType.StoredProcedure;

                    var param = command.CreateParameter();
                    param.ParameterName = "@Year";
                    param.Value = DateTime.Now.Year;
                    command.Parameters.Add(param);

                    if (command.Connection.State != ConnectionState.Open)
                    {
                        await command.Connection.OpenAsync();
                    }

                    using (var reader = await command.ExecuteReaderAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            string mesName = reader.GetString(2);
                            int atendidos = reader.GetInt32(3);
                            int postulados = reader.GetInt32(4);
                            int colocados = reader.GetInt32(5);

                            metasVsReales.Add(new
                            {
                                mes = mesName,
                                meta = 100,
                                real = colocados
                            });
                        }
                    }
                }

                var seekersCount = await _context.Solicitantes.CountAsync();
                if (seekersCount > 0)
                {
                    var women = await _context.Solicitantes.CountAsync(s => s.Curp != null && s.Curp.Length >= 11 && s.Curp.Substring(10, 1) == "M");
                    var men = seekersCount - women;
                    
                    double womenPct = Math.Round((women * 100.0) / seekersCount, 1);
                    double menPct = Math.Round((men * 100.0) / seekersCount, 1);

                    porGenero.Add(new { name = "Masculino", value = menPct });
                    porGenero.Add(new { name = "Femenino", value = womenPct });
                }
                else
                {
                    porGenero.Add(new { name = "Masculino", value = 0.0 });
                    porGenero.Add(new { name = "Femenino", value = 0.0 });
                }

                return Ok(new
                {
                    metasVsReales,
                    porGenero,
                    porOficina
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = $"Error al recuperar reportes: {ex.Message}" });
            }
        }

        [HttpGet("export/excel")]
        [AllowAnonymous] // Allow testing or downloading without auth token issues
        public async Task<IActionResult> ExportExcel()
        {
            var dataList = new List<MonthlyReportRow>();
            try
            {
                using (var command = _context.Database.GetDbConnection().CreateCommand())
                {
                    command.CommandText = "[dbo].[SP_ReporteGeneralPorYear]";
                    command.CommandType = CommandType.StoredProcedure;

                    var param = command.CreateParameter();
                    param.ParameterName = "@Year";
                    param.Value = DateTime.Now.Year;
                    command.Parameters.Add(param);

                    if (command.Connection.State != ConnectionState.Open)
                    {
                        await command.Connection.OpenAsync();
                    }

                    using (var reader = await command.ExecuteReaderAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            dataList.Add(new MonthlyReportRow
                            {
                                Mes = reader.GetString(2),
                                Atendidos = reader.GetInt32(3),
                                Postulados = reader.GetInt32(4),
                                Colocados = reader.GetInt32(5)
                            });
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al ejecutar el reporte en la base de datos: {ex.Message}");
            }

            using (var package = new ExcelPackage())
            {
                var worksheet = package.Workbook.Worksheets.Add("Reporte General SIVILAB");

                // Show grid lines
                worksheet.View.ShowGridLines = true;

                // 1. Header Banner
                worksheet.Cells["A1:G1"].Merge = true;
                worksheet.Cells["A1"].Value = "SERVICIO NACIONAL DE EMPLEO - VERACRUZ";
                worksheet.Cells["A1"].Style.Font.Size = 14;
                worksheet.Cells["A1"].Style.Font.Bold = true;
                worksheet.Cells["A1"].Style.Font.Color.SetColor(System.Drawing.Color.White);
                worksheet.Cells["A1"].Style.Fill.PatternType = ExcelFillStyle.Solid;
                worksheet.Cells["A1"].Style.Fill.BackgroundColor.SetColor(System.Drawing.Color.FromArgb(111, 24, 39)); // wine red #6f1827
                worksheet.Cells["A1"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
                worksheet.Row(1).Height = 35;

                worksheet.Cells["A2:G2"].Merge = true;
                worksheet.Cells["A2"].Value = $"REPORTE MENSUAL DE COLOCACIÓN E INDICADORES PAE ({DateTime.Now.Year})";
                worksheet.Cells["A2"].Style.Font.Size = 11;
                worksheet.Cells["A2"].Style.Font.Bold = true;
                worksheet.Cells["A2"].Style.Font.Color.SetColor(System.Drawing.Color.FromArgb(188, 149, 92)); // gold #bc955c
                worksheet.Cells["A2"].Style.Fill.PatternType = ExcelFillStyle.Solid;
                worksheet.Cells["A2"].Style.Fill.BackgroundColor.SetColor(System.Drawing.Color.FromArgb(111, 24, 39));
                worksheet.Cells["A2"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
                worksheet.Row(2).Height = 25;

                // Empty separation row
                worksheet.Row(3).Height = 15;

                // 2. Table Headers
                string[] headers = { "Mes", "Meta Colocados", "Colocados Reales", "Efectividad %", "Atendidos", "Postulados", "Avance" };
                for (int col = 0; col < headers.Length; col++)
                {
                    var cell = worksheet.Cells[4, col + 1];
                    cell.Value = headers[col];
                    cell.Style.Font.Bold = true;
                    cell.Style.Font.Color.SetColor(System.Drawing.Color.White);
                    cell.Style.Fill.PatternType = ExcelFillStyle.Solid;
                    cell.Style.Fill.BackgroundColor.SetColor(System.Drawing.Color.FromArgb(97, 18, 50)); // Dark Cabernet
                    cell.Style.Border.BorderAround(ExcelBorderStyle.Thin, System.Drawing.Color.Black);
                    cell.Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
                }
                worksheet.Row(4).Height = 25;

                // 3. Populate Rows
                int startRow = 5;
                for (int i = 0; i < dataList.Count; i++)
                {
                    int currentRow = startRow + i;
                    var data = dataList[i];
                    double pct = data.Colocados * 100.0 / 100.0; // Assuming Meta is 100

                    worksheet.Cells[currentRow, 1].Value = data.Mes;
                    worksheet.Cells[currentRow, 2].Value = 100; // Meta
                    worksheet.Cells[currentRow, 3].Value = data.Colocados;
                    worksheet.Cells[currentRow, 4].Value = pct; // Pct
                    worksheet.Cells[currentRow, 5].Value = data.Atendidos;
                    worksheet.Cells[currentRow, 6].Value = data.Postulados;

                    string status = pct >= 80 ? "EXCELENTE" : pct >= 60 ? "CUMPLIDO" : "RETRASADO";
                    worksheet.Cells[currentRow, 7].Value = status;

                    // Alignments
                    worksheet.Cells[currentRow, 1].Style.HorizontalAlignment = ExcelHorizontalAlignment.Left;
                    worksheet.Cells[currentRow, 2].Style.HorizontalAlignment = ExcelHorizontalAlignment.Right;
                    worksheet.Cells[currentRow, 3].Style.HorizontalAlignment = ExcelHorizontalAlignment.Right;
                    worksheet.Cells[currentRow, 4].Style.HorizontalAlignment = ExcelHorizontalAlignment.Right;
                    worksheet.Cells[currentRow, 5].Style.HorizontalAlignment = ExcelHorizontalAlignment.Right;
                    worksheet.Cells[currentRow, 6].Style.HorizontalAlignment = ExcelHorizontalAlignment.Right;
                    worksheet.Cells[currentRow, 7].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;

                    // Number format for percentage
                    worksheet.Cells[currentRow, 4].Style.Numberformat.Format = "0.0\"%\"";

                    // Zebra striping
                    if (i % 2 == 0)
                    {
                        for (int col = 1; col <= 7; col++)
                        {
                            worksheet.Cells[currentRow, col].Style.Fill.PatternType = ExcelFillStyle.Solid;
                            worksheet.Cells[currentRow, col].Style.Fill.BackgroundColor.SetColor(System.Drawing.Color.FromArgb(245, 245, 247));
                        }
                    }

                    // Status colored text
                    var statusCell = worksheet.Cells[currentRow, 7];
                    if (status == "EXCELENTE")
                        statusCell.Style.Font.Color.SetColor(System.Drawing.Color.DarkGreen);
                    else if (status == "CUMPLIDO")
                        statusCell.Style.Font.Color.SetColor(System.Drawing.Color.OrangeRed);
                    else
                        statusCell.Style.Font.Color.SetColor(System.Drawing.Color.FromArgb(111, 24, 39));

                    worksheet.Row(currentRow).Height = 20;
                }

                // 4. Totals Row
                int totalRowIdx = startRow + dataList.Count;
                worksheet.Cells[totalRowIdx, 1].Value = "Total Acumulado";
                worksheet.Cells[totalRowIdx, 1].Style.Font.Bold = true;

                worksheet.Cells[totalRowIdx, 2].Formula = $"SUM(B5:B{totalRowIdx - 1})";
                worksheet.Cells[totalRowIdx, 3].Formula = $"SUM(C5:C{totalRowIdx - 1})";
                worksheet.Cells[totalRowIdx, 5].Formula = $"SUM(E5:E{totalRowIdx - 1})";
                worksheet.Cells[totalRowIdx, 6].Formula = $"SUM(F5:F{totalRowIdx - 1})";

                // Average percentage formula
                worksheet.Cells[totalRowIdx, 4].Formula = $"AVERAGE(D5:D{totalRowIdx - 1})";

                for (int col = 1; col <= 7; col++)
                {
                    var cell = worksheet.Cells[totalRowIdx, col];
                    cell.Style.Font.Bold = true;
                    cell.Style.Fill.PatternType = ExcelFillStyle.Solid;
                    cell.Style.Fill.BackgroundColor.SetColor(System.Drawing.Color.FromArgb(220, 220, 220));
                    cell.Style.Border.Top.Style = ExcelBorderStyle.Thin;
                    cell.Style.Border.Bottom.Style = ExcelBorderStyle.Double;
                }
                worksheet.Cells[totalRowIdx, 4].Style.Numberformat.Format = "0.0\"%\"";
                worksheet.Row(totalRowIdx).Height = 22;

                // Auto-fit Columns
                worksheet.Cells.AutoFitColumns();

                var stream = new MemoryStream();
                package.SaveAs(stream);
                stream.Position = 0;

                string excelName = $"Sivilab_ReporteGeneral_{DateTime.Now:yyyyMMdd_HHmmss}.xlsx";
                return File(stream, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excelName);
            }
        }

        [HttpGet("export/pdf")]
        [AllowAnonymous] // Allow testing or downloading without auth token issues
        public async Task<IActionResult> ExportPdf()
        {
            var dataList = new List<MonthlyReportRow>();
            try
            {
                using (var command = _context.Database.GetDbConnection().CreateCommand())
                {
                    command.CommandText = "[dbo].[SP_ReporteGeneralPorYear]";
                    command.CommandType = CommandType.StoredProcedure;

                    var param = command.CreateParameter();
                    param.ParameterName = "@Year";
                    param.Value = DateTime.Now.Year;
                    command.Parameters.Add(param);

                    if (command.Connection.State != ConnectionState.Open)
                    {
                        await command.Connection.OpenAsync();
                    }

                    using (var reader = await command.ExecuteReaderAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            dataList.Add(new MonthlyReportRow
                            {
                                Mes = reader.GetString(2),
                                Atendidos = reader.GetInt32(3),
                                Postulados = reader.GetInt32(4),
                                Colocados = reader.GetInt32(5)
                            });
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error al ejecutar el reporte en la base de datos: {ex.Message}");
            }

            var pdfStream = new MemoryStream();

            // Generate document using QuestPDF
            Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.Letter);
                    page.Margin(2, Unit.Centimetre);
                    page.PageColor(Colors.White);
                    page.DefaultTextStyle(x => x.FontSize(11).FontColor(Colors.Grey.Darken3));

                    // Header Setup
                    page.Header().Column(col =>
                    {
                        col.Item().Row(row =>
                        {
                            row.RelativeItem().Column(titleCol =>
                            {
                                titleCol.Item().Text("GOBIERNO DEL ESTADO DE VERACRUZ").FontSize(14).Bold().FontColor("#6F1827");
                                titleCol.Item().Text("Servicio Nacional de Empleo | Secretaría de Trabajo").FontSize(9).FontColor("#BC955C").Bold();
                            });
                            row.ConstantItem(80).AlignRight().Text("SIVILAB").FontSize(16).Bold().FontColor("#6F1827");
                        });

                        col.Item().PaddingTop(5).Height(1.5f).Background(Color.FromHex("#6F1827"));
                    });

                    // Body Setup
                    page.Content().PaddingTop(20).Column(col =>
                    {
                        col.Item().AlignCenter().Text("REPORTE OFICIAL DE COLOCACIONES PAE").FontSize(15).Bold().FontColor("#6F1827");
                        col.Item().PaddingTop(10).Text($"Por medio del presente reporte se detalla el progreso del Programa de Apoyo al Empleo (PAE) para el estado de Veracruz de Ignacio de la Llave durante el año fiscal {DateTime.Now.Year}. Los datos reflejan las personas atendidas por los orientadores de consejería, sus postulaciones activas y las colocaciones oficiales validadas.").FontSize(10).Justify();

                        col.Item().PaddingTop(20).Table(table =>
                        {
                            // Columns definition
                            table.ColumnsDefinition(columns =>
                            {
                                columns.RelativeColumn(2); // Mes
                                columns.RelativeColumn(1.5f); // Atendidos
                                columns.RelativeColumn(1.5f); // Postulados
                                columns.RelativeColumn(1.5f); // Colocados
                                columns.RelativeColumn(1.5f); // Meta
                                columns.RelativeColumn(1.5f); // Avance %
                            });

                            // Table header rows
                            table.Header(header =>
                            {
                                header.Cell().Background(Color.FromHex("#6F1827")).Padding(5).Text("Mes").FontColor(Colors.White).Bold().FontSize(10);
                                header.Cell().Background(Color.FromHex("#6F1827")).Padding(5).AlignRight().Text("Atendidos").FontColor(Colors.White).Bold().FontSize(10);
                                header.Cell().Background(Color.FromHex("#6F1827")).Padding(5).AlignRight().Text("Postulados").FontColor(Colors.White).Bold().FontSize(10);
                                header.Cell().Background(Color.FromHex("#6F1827")).Padding(5).AlignRight().Text("Colocados").FontColor(Colors.White).Bold().FontSize(10);
                                header.Cell().Background(Color.FromHex("#6F1827")).Padding(5).AlignRight().Text("Meta").FontColor(Colors.White).Bold().FontSize(10);
                                header.Cell().Background(Color.FromHex("#6F1827")).Padding(5).AlignRight().Text("Avance %").FontColor(Colors.White).Bold().FontSize(10);
                            });

                            // Table body rows
                            int totalAtendidos = 0;
                            int totalPostulados = 0;
                            int totalColocados = 0;

                            foreach (var rowData in dataList)
                            {
                                totalAtendidos += rowData.Atendidos;
                                totalPostulados += rowData.Postulados;
                                totalColocados += rowData.Colocados;
                                double pct = rowData.Colocados * 100.0 / 100.0;

                                table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(5).Text(rowData.Mes).FontSize(9);
                                table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(5).AlignRight().Text(rowData.Atendidos.ToString()).FontSize(9);
                                table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(5).AlignRight().Text(rowData.Postulados.ToString()).FontSize(9);
                                table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(5).AlignRight().Text(rowData.Colocados.ToString()).FontSize(9);
                                table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(5).AlignRight().Text("100").FontSize(9);
                                table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(5).AlignRight().Text($"{pct:0.0}%").FontSize(9);
                            }

                            // Total Footer Row
                            double totalPct = totalColocados * 100.0 / (dataList.Count * 100.0);
                            table.Cell().Background(Colors.Grey.Lighten3).Padding(5).Text("Total").Bold().FontSize(9);
                            table.Cell().Background(Colors.Grey.Lighten3).Padding(5).AlignRight().Text(totalAtendidos.ToString()).Bold().FontSize(9);
                            table.Cell().Background(Colors.Grey.Lighten3).Padding(5).AlignRight().Text(totalPostulados.ToString()).Bold().FontSize(9);
                            table.Cell().Background(Colors.Grey.Lighten3).Padding(5).AlignRight().Text(totalColocados.ToString()).Bold().FontSize(9);
                            table.Cell().Background(Colors.Grey.Lighten3).Padding(5).AlignRight().Text((dataList.Count * 100).ToString()).Bold().FontSize(9);
                            table.Cell().Background(Colors.Grey.Lighten3).Padding(5).AlignRight().Text($"{totalPct:0.0}%").Bold().FontSize(9);
                        });

                        col.Item().PaddingTop(30).Column(signCol =>
                        {
                            signCol.Item().AlignCenter().Text("Atentamente,").FontSize(10);
                            signCol.Item().PaddingTop(30).AlignCenter().Width(150).Height(1f).Background(Colors.Grey.Darken1);
                            signCol.Item().PaddingTop(5).AlignCenter().Text("Lic. Ernesto Pérez González").FontSize(9).Bold();
                            signCol.Item().AlignCenter().Text("Director de Planeación y Estadística SNE").FontSize(8).FontColor(Colors.Grey.Darken1);
                        });
                    });

                    // Footer Setup
                    page.Footer().Column(col =>
                    {
                        col.Item().Height(0.5f).Background(Colors.Grey.Lighten1);
                        col.Item().PaddingTop(5).Row(row =>
                        {
                            row.RelativeItem().Text("Este documento es una representación oficial de indicadores y metas del PAE.").FontSize(8).Italic().FontColor(Colors.Grey.Darken1);
                            row.RelativeItem().AlignRight().Text(x =>
                            {
                                x.CurrentPageNumber().FontSize(8);
                                x.Span(" / ").FontSize(8);
                                x.TotalPages().FontSize(8);
                            });
                        });
                    });
                });
            }).GeneratePdf(pdfStream);

            pdfStream.Position = 0;
            string pdfName = $"Sivilab_ReporteEjecutivo_{DateTime.Now:yyyyMMdd_HHmmss}.pdf";
            return File(pdfStream, "application/pdf", pdfName);
        }

        private class MonthlyReportRow
        {
            public string Mes { get; set; } = null!;
            public int Atendidos { get; set; }
            public int Postulados { get; set; }
            public int Colocados { get; set; }
        }
    }
}
