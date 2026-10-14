using System;
using System.Net;
using System.Net.Mail;
using System.Threading.Tasks;

namespace Sivilab.Core.Services
{
    public interface IEmailService
    {
        Task EnviarCorreoAsync(string destinatario, string asunto, string cuerpoHtml);
    }

    public class EmailService : IEmailService
    {
        private readonly SmtpConfigService _smtpConfigService;

        public EmailService(SmtpConfigService smtpConfigService)
        {
            _smtpConfigService = smtpConfigService;
        }

        public async Task EnviarCorreoAsync(string destinatario, string asunto, string cuerpoHtml)
        {
            var config = await _smtpConfigService.ObtenerConfiguracionAsync();

            if (string.IsNullOrWhiteSpace(config.Host) || string.IsNullOrWhiteSpace(config.Usuario) || string.IsNullOrWhiteSpace(config.Contrasena))
            {
                throw new Exception("La configuración SMTP no está completa. Verifique en el panel de administración.");
            }

            try
            {
                using var client = new SmtpClient(config.Host, config.Puerto)
                {
                    Credentials = new NetworkCredential(config.Usuario, config.Contrasena),
                    EnableSsl = config.EnableSsl
                };

                using var mailMessage = new MailMessage
                {
                    From = new MailAddress(config.Usuario, "SIVILAB - Servicio Nacional de Empleo Chiapas", System.Text.Encoding.UTF8),
                    Subject = asunto,
                    Body = cuerpoHtml,
                    IsBodyHtml = true,
                    SubjectEncoding = System.Text.Encoding.UTF8,
                    BodyEncoding = System.Text.Encoding.UTF8,
                    HeadersEncoding = System.Text.Encoding.UTF8
                };

                // Asegurar Content-Type UTF-8 mediante AlternateView estándar
                var htmlView = AlternateView.CreateAlternateViewFromString(cuerpoHtml, System.Text.Encoding.UTF8, "text/html");
                htmlView.ContentType.CharSet = "utf-8";
                mailMessage.AlternateViews.Add(htmlView);

                mailMessage.To.Add(destinatario);

                using var cts = new System.Threading.CancellationTokenSource(TimeSpan.FromSeconds(15));
                await client.SendMailAsync(mailMessage, cts.Token);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error al enviar correo a {destinatario}: {ex.Message}");
                throw new Exception("No se pudo enviar el correo con el código. Verifique la configuración SMTP.");
            }
        }
    }
}
