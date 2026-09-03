using System;
using System.IO;
using System.Text.Json;
using System.Threading.Tasks;

namespace Sivilab.Core.Services
{
    public class SmtpConfigModel
    {
        public string Host { get; set; } = "smtp.gmail.com";
        public int Puerto { get; set; } = 587;
        public string Usuario { get; set; } = "snechiapas.contacto@gmail.com";
        public string Contrasena { get; set; } = "xalf 1507 28xx"; // Ejemplo o existente
        public bool EnableSsl { get; set; } = true;
    }

    public class SmtpConfigService
    {
        private readonly string _filePath;

        public SmtpConfigService()
        {
            var baseDirectory = AppDomain.CurrentDomain.BaseDirectory;
            var dataFolder = Path.Combine(baseDirectory, "Data");
            if (!Directory.Exists(dataFolder))
            {
                Directory.CreateDirectory(dataFolder);
            }
            _filePath = Path.Combine(dataFolder, "SmtpConfig.json");
        }

        public async Task<SmtpConfigModel> ObtenerConfiguracionAsync()
        {
            var config = new SmtpConfigModel();
            if (!File.Exists(_filePath))
            {
                return config;
            }

            try
            {
                var json = await File.ReadAllTextAsync(_filePath);
                var savedConfig = JsonSerializer.Deserialize<SmtpConfigModel>(json);
                if (savedConfig != null)
                {
                    config = savedConfig;
                }
            }
            catch
            {
                // Ignorar error y retornar default
            }
            return config;
        }

        public async Task GuardarConfiguracionAsync(SmtpConfigModel configuracion)
        {
            var newJson = JsonSerializer.Serialize(configuracion, new JsonSerializerOptions { WriteIndented = true });
            await File.WriteAllTextAsync(_filePath, newJson);
        }
    }
}
