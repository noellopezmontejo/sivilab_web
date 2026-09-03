using System;
using System.IO;
using System.Text.Json;
using System.Threading.Tasks;

namespace Sivilab.Core.Services
{
    public class ConfiguracionUIModel
    {
        public string MensajePostulacion { get; set; } = "¡Te has postulado con éxito a esta vacante! Nuestro equipo revisará tu perfil en breve.";
        public bool HabilitarPostulacion { get; set; } = true;
    }

    public class ConfiguracionUIService
    {
        private readonly string _filePath;

        public ConfiguracionUIService()
        {
            var baseDirectory = AppDomain.CurrentDomain.BaseDirectory;
            var dataFolder = Path.Combine(baseDirectory, "Data");
            if (!Directory.Exists(dataFolder))
            {
                Directory.CreateDirectory(dataFolder);
            }
            _filePath = Path.Combine(dataFolder, "ConfiguracionUI.json");
        }

        public async Task<ConfiguracionUIModel> ObtenerConfiguracionAsync()
        {
            var config = new ConfiguracionUIModel();
            if (!File.Exists(_filePath))
            {
                return config;
            }

            try
            {
                var json = await File.ReadAllTextAsync(_filePath);
                var savedConfig = JsonSerializer.Deserialize<ConfiguracionUIModel>(json);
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

        public async Task GuardarConfiguracionAsync(ConfiguracionUIModel configuracion)
        {
            var newJson = JsonSerializer.Serialize(configuracion, new JsonSerializerOptions { WriteIndented = true });
            await File.WriteAllTextAsync(_filePath, newJson);
        }
    }
}
