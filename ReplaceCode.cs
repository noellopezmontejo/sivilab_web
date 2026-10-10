using System;
using System.IO;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        var path = @"d:\2026\VisualCode\SivilabWeb\backend-net\Sivilab.WebApi\Controllers\CallCenterController.cs";
        var lines = new List<string>(File.ReadAllLines(path));
        var newLines = new List<string>();
        int i = 0;
        while (i < lines.Count)
        {
            if (lines[i].Contains("page.Header().Column(col =>"))
            {
                newLines.Add(lines[i]);
                i++;
                // Skip until page.Content
                while (!lines[i].Contains("page.Content().PaddingTop(20).Column(col =>"))
                {
                    i++;
                }
                
                string headerCode = @"                        {
                            col.Item().Row(row =>
                            {
                                if (System.IO.File.Exists(logoIzqPath)) 
                                    row.ConstantItem(120).Image(logoIzqPath);
                                else 
                                    row.ConstantItem(120);

                                row.RelativeItem().AlignCenter().Column(c => 
                                {
                                    c.Item().Text("SECRETARÍA DE ECONOMÍA Y DEL TRABAJO").FontSize(12).Bold().FontColor("#611232");
                                    c.Item().Text("SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO").FontSize(10).FontColor(QuestPDF.Helpers.Colors.Grey.Darken2);
                                    c.Item().Text("DIRECCIÓN DE VINCULACIÓN LABORAL").FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                });

                                if (System.IO.File.Exists(logoDerPath)) 
                                    row.ConstantItem(120).AlignRight().Image(logoDerPath);
                                else 
                                    row.ConstantItem(120);
                            });

                            col.Item().PaddingTop(20).AlignCenter().Column(c =>
                            {
                                c.Item().AlignCenter().Text("Historial de Interacciones (Prospecto)").FontSize(16).Bold().FontColor(QuestPDF.Helpers.Colors.Black);
                                c.Item().AlignCenter().Text(nombreCompleto.ToUpper()).FontSize(11).FontColor(QuestPDF.Helpers.Colors.Grey.Darken2);
                                c.Item().AlignCenter().Text($"Fecha de emisión: {DateTime.Now:d 'de' MMMM 'de' yyyy} | ID Sistema: {id}").FontSize(9).FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                            });

                            col.Item().PaddingTop(15).LineHorizontal(4).LineColor("#611232");
                        });";
                newLines.AddRange(headerCode.Split(new[] { "\r\n", "\r", "\n" }, StringSplitOptions.None));
                newLines.Add(lines[i]); // page.Content...
                i++;
                newLines.Add(lines[i]); // {
                i++;
                
                // Skip the next block until foreach
                while (!lines[i].Contains("foreach (var intx in interacciones)"))
                {
                    i++;
                }
                
                // Now skip the entire foreach loop and if statement until page.Footer
                while (!lines[i].Contains("page.Footer().Column(col =>"))
                {
                    i++;
                }

                string contentCode = @"                            foreach (var intx in interacciones)
                            {
                                col.Item().PaddingTop(15).PaddingBottom(15).Column(c =>
                                {
                                    c.Item().Row(row =>
                                    {
                                        row.AutoItem().Background("#e0e7ff").PaddingVertical(4).PaddingHorizontal(12)
                                           .Text("LLAMADA").FontSize(9).Bold().FontColor("#4338ca");
                                        
                                        DateTime fechaHora = intx.FechaHora ?? intx.fechaHora;
                                        var fechaStr = fechaHora.ToString("d 'de' MMMM 'de' yyyy 'a las' h:mm tt");
                                        row.RelativeItem().PaddingLeft(15).AlignMiddle()
                                           .Text(fechaStr).FontSize(9).SemiBold().FontColor(QuestPDF.Helpers.Colors.Grey.Darken2);

                                        string desc = intx.ResultadoDescripcion ?? intx.resultadoDescripcion;
                                        if (!string.IsNullOrEmpty(desc))
                                        {
                                            row.AutoItem().Background("#f1f5f9").PaddingVertical(4).PaddingHorizontal(12)
                                               .Text(desc.ToUpper()).FontSize(9).Bold().FontColor(QuestPDF.Helpers.Colors.Grey.Darken3);
                                        }
                                    });

                                    string obs = intx.Observaciones ?? intx.observaciones;
                                    c.Item().PaddingTop(10).Text(obs).FontSize(10).FontColor(QuestPDF.Helpers.Colors.Grey.Darken3);
                                    
                                    string cons = intx.NombreConsejero ?? intx.nombreConsejero;
                                    if (!string.IsNullOrEmpty(cons))
                                    {
                                        c.Item().PaddingTop(5).Text($"Por: {cons}").FontSize(8).Italic().FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                                    }
                                });

                                col.Item().LineHorizontal(1).LineColor(QuestPDF.Helpers.Colors.Grey.Lighten3);
                            }

                            if (!interacciones.Any())
                            {
                                col.Item().PaddingTop(20).AlignCenter().Text("No hay interacciones registradas.").FontColor(QuestPDF.Helpers.Colors.Grey.Medium);
                            }
                        });";
                newLines.AddRange(contentCode.Split(new[] { "\r\n", "\r", "\n" }, StringSplitOptions.None));
                
                newLines.Add(lines[i]); // page.Footer...
            }
            else
            {
                newLines.Add(lines[i]);
            }
            i++;
        }
        File.WriteAllLines(path, newLines);
    }
}
