using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using Sivilab.Core.DTOs.AtencionCiudadana;
using Sivilab.Core.Interfaces;

namespace Sivilab.Infrastructure.Services
{
    public class AtencionCiudadanaService : IAtencionCiudadanaService
    {
        private readonly IAtencionCiudadanaRepository _repository;

        public AtencionCiudadanaService(IAtencionCiudadanaRepository repository)
        {
            _repository = repository;
            // Configurar licencia comunitaria de QuestPDF
            QuestPDF.Settings.License = LicenseType.Community;
            QuestPDF.Settings.UseSystemFonts = true;
        }

        public async Task<int> CrearAperturaAsync(MemorandumAperturaDto dto)
        {
            return await _repository.CrearAperturaAsync(dto);
        }

        public async Task VincularElementoAsync(int idMemorandum, int idPersona, string tipoElemento, string? historialSeguimiento)
        {
            await _repository.VincularElementoAsync(idMemorandum, idPersona, tipoElemento, historialSeguimiento);
        }

        public async Task CerrarMemorandumAsync(MemorandumCierreDto dto)
        {
            await _repository.CerrarMemorandumAsync(dto);
        }

        public async Task<bool> ReaperturarMemorandumAsync(int idMemorandum)
        {
            return await _repository.ReaperturarMemorandumAsync(idMemorandum);
        }

        public async Task<IEnumerable<MemorandumListadoDto>> ObtenerListadoAsync(string? estado)
        {
            return await _repository.ObtenerListadoAsync(estado);
        }

        public async Task<MemorandumDetalleDto?> ObtenerDetalleCompletoAsync(int idMemorandum)
        {
            return await _repository.ObtenerDetalleCompletoAsync(idMemorandum);
        }

        public async Task<byte[]> GenerarPdfExpedienteAsync(int idMemorandum)
        {
            var detalle = await _repository.ObtenerDetalleCompletoAsync(idMemorandum);
            if (detalle == null)
            {
                throw new System.Exception("El memorándum no existe.");
            }

            var logoIzqPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "logo_izq.png");
            var logoDerPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "logo_der.png");
            var plecaPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos", "pleca.png");

            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.Letter);
                    page.MarginTop(1.5f, Unit.Centimetre);
                    page.MarginBottom(1f, Unit.Centimetre);
                    page.MarginLeft(2f, Unit.Centimetre);
                    page.MarginRight(2f, Unit.Centimetre);
                    page.PageColor(Colors.White);
                    page.DefaultTextStyle(x => x.FontSize(11).FontColor(Colors.Black));

                    // Header Institucional
                    page.Header().Column(col =>
                    {
                        col.Item().Row(row =>
                        {
                            if (File.Exists(logoIzqPath))
                            {
                                row.ConstantItem(80).Image(logoIzqPath);
                            }
                            else
                            {
                                row.ConstantItem(80);
                            }

                            row.RelativeItem().AlignCenter().Column(c =>
                            {
                                // Espacio central
                            });

                            if (File.Exists(logoDerPath))
                            {
                                row.ConstantItem(250).AlignRight().Image(logoDerPath);
                            }
                            else
                            {
                                row.ConstantItem(250);
                            }
                        });

                        col.Item().PaddingTop(10).AlignCenter().Column(c =>
                        {
                            c.Item().Text("Subsecretaría del Servicio Nacional de Empleo Chiapas").FontSize(11).Bold();
                            c.Item().Text("2026, \"Año de Jaime Sabines Gutiérrez\"").FontSize(11).Italic();
                        });
                    });

                    // Body
                    page.Content().PaddingTop(20).Column(col =>
                    {
                        // Fecha y Folio (Alineado a la derecha)
                        col.Item().AlignRight().Column(c =>
                        {
                            var numOficio = string.IsNullOrWhiteSpace(detalle.NumeroMemorandumCierre) 
                                ? detalle.NumeroMemorandumApertura 
                                : detalle.NumeroMemorandumCierre;
                            
                            c.Item().Text($"Oficio No. {numOficio}").Bold();
                            
                            var fecha = detalle.FechaEmisionCierre?.ToString("MMMM dd 'de' yyyy", new System.Globalization.CultureInfo("es-MX"));
                            if (fecha != null)
                            {
                                // Capitalizar primer letra del mes
                                fecha = char.ToUpper(fecha[0]) + fecha.Substring(1);
                            }
                            c.Item().Text($"{detalle.LugarEmision};");
                            c.Item().Text(fecha ?? "");
                        });

                        // Destinatario
                        col.Item().PaddingTop(30).Column(c =>
                        {
                            c.Item().Text(detalle.DestinatarioNombre).Bold();
                            c.Item().Text(detalle.DestinatarioPuesto);
                            c.Item().Text("Unidad del Servicio Nacional de Empleo");
                        });

                        // Saludo
                        col.Item().PaddingTop(30).Text($"Distinguida(o) {detalle.DestinatarioNombre}:").Italic().Bold();

                        // Cuerpo
                        var cuerpoSinHtml = System.Text.RegularExpressions.Regex.Replace(detalle.CuerpoDocumento ?? "", "<.*?>", String.Empty);
                        cuerpoSinHtml = cuerpoSinHtml.Replace("&nbsp;", " ").Trim();
                        col.Item().PaddingTop(20).Text(cuerpoSinHtml).Justify();

                        // Despedida
                        col.Item().PaddingTop(20).Text("Sin otro particular, reciba un cordial saludo.");

                        // Emisor / Firma
                        col.Item().PaddingTop(40).Text("Atentamente:").Bold();

                        col.Item().PaddingTop(60).Column(c =>
                        {
                            c.Item().Text(detalle.EmisorCierreNombre?.ToUpper()).Bold();
                            c.Item().Text(detalle.EmisorCierrePuesto?.ToUpper()).Bold();
                        });
                    });

                    // Footer
                    page.Footer().Column(col =>
                    {
                        col.Item().Text("c.c.p. Archivo.").FontSize(7).Bold();

                        col.Item().PaddingTop(15).Text("Boulevard Andrés Serra Rojas No. 1090,\nEdificio Anexo 1A, Torre Chiapas, Col. Paso Limón C.P. 29045\nTuxtla Gutiérrez, Chiapas. Tel. (961) 961 6890630 Ext. 103")
                            .FontSize(6).FontColor(Colors.Grey.Medium);
                        
                        if (File.Exists(plecaPath))
                        {
                            col.Item().PaddingTop(5).Image(plecaPath);
                        }
                    });
                });
            });

            using var stream = new MemoryStream();
            document.GeneratePdf(stream);
            return stream.ToArray();
        }
    }
}
