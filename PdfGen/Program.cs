using System;
using System.IO;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace PdfGen
{
    class Program
    {
        static void Main(string[] args)
        {
            QuestPDF.Settings.License = LicenseType.Community;
            
            var logoIzqPath = @"D:\2026\VisualCode\SivilabWeb\backend-net\Sivilab.WebApi\wwwroot\uploads\logos\logo_izq.png";
            var logoDerPath = @"D:\2026\VisualCode\SivilabWeb\backend-net\Sivilab.WebApi\wwwroot\uploads\logos\logo_der.png";
            
            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(2, Unit.Centimetre);
                    page.PageColor(Colors.White);
                    page.DefaultTextStyle(x => x.FontSize(11).FontFamily(""));

                    page.Header().Row(row =>
                    {
                        if (File.Exists(logoIzqPath))
                        {
                            row.ConstantItem(100).Image(logoIzqPath);
                        }
                        
                        row.RelativeItem().Column(col =>
                        {
                            col.Item().AlignCenter().Text("SIVILAB - BOLSA DE TRABAJO Y CONSEJERÍA").SemiBold().FontSize(14).FontColor(Colors.Blue.Darken2);
                            col.Item().AlignCenter().Text("Reporte Ejecutivo: Lógica de Gamificación").FontSize(12).FontColor(Colors.Grey.Darken2);
                        });
                        
                        if (File.Exists(logoDerPath))
                        {
                            row.ConstantItem(100).Image(logoDerPath);
                        }
                    });

                    page.Content().PaddingVertical(1, Unit.Centimetre).Column(col =>
                    {
                        col.Item().Text("1. Objetivo del Sistema de Gamificación").SemiBold().FontSize(14).FontColor(Colors.Blue.Darken2);
                        col.Item().PaddingBottom(10).Text("El sistema de gamificación tiene como objetivo principal incentivar el desempeño de los Consejeros mediante un esquema de puntos. Estos puntos reflejan el impacto cualitativo y cuantitativo de las acciones realizadas en la plataforma SIVILAB.");

                        col.Item().PaddingTop(10).Text("2. Tabla de Valoración (KPIs)").SemiBold().FontSize(14).FontColor(Colors.Blue.Darken2);
                        
                        col.Item().PaddingTop(5).PaddingBottom(15).Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.ConstantColumn(120);
                                columns.RelativeColumn();
                                columns.ConstantColumn(80);
                            });

                            // Header
                            table.Header(header =>
                            {
                                header.Cell().Background(Colors.Blue.Darken2).Padding(5).Text("Indicador").FontColor(Colors.White).SemiBold();
                                header.Cell().Background(Colors.Blue.Darken2).Padding(5).Text("Descripción de la Acción").FontColor(Colors.White).SemiBold();
                                header.Cell().Background(Colors.Blue.Darken2).Padding(5).Text("Valor (Pts)").FontColor(Colors.White).SemiBold().AlignCenter();
                            });

                            // Rows
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("ATEN. (Atenciones)");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("Atención brindada a un solicitante en el sistema.");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("5").AlignCenter().SemiBold().FontColor(Colors.Blue.Darken1);

                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("VINC. (Vinculaciones)");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("Vinculación de un candidato con una oferta de empleo (Seguimiento).");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("10").AlignCenter().SemiBold().FontColor(Colors.Blue.Darken1);

                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("COLOC. (Colocaciones)");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("Colocación exitosa de un candidato en una vacante.");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("50").AlignCenter().SemiBold().FontColor(Colors.Green.Darken2);

                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("EXP. (Exp. Perfectos)");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("Alta de un solicitante con todos los datos clave completos (RFC, CURP, Email, Escolaridad, Habilidades, etc).");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2).Padding(5).Text("15").AlignCenter().SemiBold().FontColor(Colors.Blue.Darken1);
                        });

                        col.Item().PaddingTop(10).Text("3. Fórmula de Cálculo Total").SemiBold().FontSize(14).FontColor(Colors.Blue.Darken2);
                        col.Item().PaddingBottom(10).Text("El puntaje total (PuntosTotales) de un Consejero se calcula mediante la suma ponderada de sus indicadores durante el periodo evaluado. La consulta base se realiza en el Stored Procedure 'sp_GetAllConsejerosGamification'.");

                        col.Item().Background(Colors.Grey.Lighten4).Padding(10).Text("PuntosTotales = (AtencionesTotales x 5) + (VinculacionesTotales x 10) + (ColocacionesTotales x 50) + (ExpedientesPerfectosTotales x 15)").FontFamily("").FontSize(10);

                        col.Item().PaddingTop(20).Text("4. Ejemplo Práctico de Cálculo").SemiBold().FontSize(14).FontColor(Colors.Blue.Darken2);
                        col.Item().PaddingBottom(5).Text("Para un Consejero con los siguientes registros:");
                        col.Item().PaddingLeft(15).Text("• 330 Atenciones = 1,650 pts");
                        col.Item().PaddingLeft(15).Text("• 47 Vinculaciones = 470 pts");
                        col.Item().PaddingLeft(15).Text("• 47 Colocaciones = 2,350 pts");
                        col.Item().PaddingLeft(15).Text("• 0 Expedientes Perfectos = 0 pts");
                        
                        col.Item().PaddingTop(10).Text("Suma Total: 1,650 + 470 + 2,350 + 0 = 4,470 Puntos.").SemiBold().FontColor(Colors.Red.Darken2);

                    });

                    page.Footer().AlignCenter().Text(x =>
                    {
                        x.Span("Generado automáticamente por SIVILAB • Página ");
                        x.CurrentPageNumber();
                        x.Span(" de ");
                        x.TotalPages();
                    });
                });
            });

            var outputPath = @"D:\2026\VisualCode\SivilabWeb\Logica_Gamificacion_SIVILAB.pdf";
            document.GeneratePdf(outputPath);
            Console.WriteLine($"PDF generated successfully at {outputPath}");
        }
    }
}
