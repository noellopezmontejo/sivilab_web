using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Sivilab.WebApi.Services
{
    public static class GeoLocationService
    {
        // Reference coordinates for all 124 municipalities of Chiapas (INEGI order) and regional cities
        private static readonly Dictionary<int, (double Lat, double Lng)> MunicipalityById = new()
        {
            { 1, (15.3400, -92.6775) },   // Acacoyagua
            { 2, (16.5542, -92.8069) },   // Acala
            { 3, (15.2792, -92.6908) },   // Acapetahua
            { 4, (16.7358, -92.0378) },   // Altamirano
            { 5, (17.3736, -92.8183) },   // Amatán
            { 6, (15.4414, -92.1158) },   // Amatenango de la Frontera
            { 7, (16.5264, -92.4347) },   // Amatenango del Valle
            { 8, (15.8739, -92.7217) },   // Ángel Albino Corzo
            { 9, (16.2367, -93.9028) },   // Arriaga
            { 10, (15.5181, -92.1528) },  // Bejucal de Ocampo
            { 11, (15.5861, -92.2536) },  // Bella Vista
            { 12, (16.7972, -93.2722) },  // Berriozábal
            { 13, (16.9961, -92.9150) },  // Bochil
            { 14, (17.0361, -92.7758) },  // El Bosque
            { 15, (14.9897, -92.1672) },  // Cacahoatán
            { 16, (17.7317, -92.0194) },  // Catazajá
            { 17, (16.6989, -93.7203) },  // Cintalapa
            { 18, (17.1333, -93.1667) },  // Coapilla
            { 19, (16.2510, -92.1342) },  // Comitán de Domínguez
            { 20, (15.9231, -92.9547) },  // La Concordia
            { 21, (17.0875, -93.2106) },  // Copainalá
            { 22, (17.0500, -92.6000) },  // Chalchihuitán
            { 23, (16.7869, -92.6881) },  // Chamula
            { 24, (16.6542, -92.2575) },  // Chanal
            { 25, (17.3389, -93.1317) },  // Chapultenango
            { 26, (16.9011, -92.6167) },  // Chenalhó
            { 27, (16.7083, -93.0139) },  // Chiapa de Corzo
            { 28, (16.5667, -92.7167) },  // Chiapilla
            { 29, (17.0333, -93.1000) },  // Chicoasén
            { 30, (15.7667, -92.5833) },  // Chicomuselo
            { 31, (17.1167, -92.2833) },  // Chilón
            { 32, (15.3167, -92.6500) },  // Escuintla
            { 33, (17.3167, -93.2333) },  // Francisco León
            { 34, (15.6600, -92.1400) },  // Frontera Comalapa
            { 35, (14.7833, -92.1667) },  // Frontera Hidalgo
            { 36, (15.5167, -92.2167) },  // La Grandeza
            { 37, (15.0167, -92.3833) },  // Huehuetán
            { 38, (16.7167, -92.4667) },  // Huixtán
            { 39, (17.1667, -92.6833) },  // Huitiupán
            { 40, (15.1417, -92.4667) },  // Huixtla
            { 41, (16.2167, -91.9833) },  // La Independencia
            { 42, (17.2833, -93.0167) },  // Ixhuatán
            { 43, (17.4333, -93.1000) },  // Ixtacomitán
            { 44, (16.8000, -92.9000) },  // Ixtapa
            { 45, (17.5000, -93.0000) },  // Ixtapangajoya
            { 46, (16.6667, -93.5833) },  // Jiquipilas
            { 47, (17.0667, -92.8667) },  // Jitotol
            { 48, (17.6500, -93.1667) },  // Juárez
            { 49, (16.8833, -92.7167) },  // Larráinzar
            { 50, (17.6500, -91.7167) },  // La Libertad
            { 51, (15.4333, -92.9000) },  // Mapastepec
            { 52, (16.3167, -91.9833) },  // Las Margaritas
            { 53, (15.3833, -92.1833) },  // Mazapa de Madero
            { 54, (14.8667, -92.4500) },  // Mazatán
            { 55, (14.8333, -92.1833) },  // Metapa
            { 56, (16.8667, -92.6333) },  // Mitontic
            { 57, (15.3667, -92.2500) },  // Motozintla
            { 58, (16.4333, -92.6000) },  // Nicolás Ruíz
            { 59, (16.9056, -91.0944) },  // Ocosingo
            { 60, (17.2167, -93.1667) },  // Ocotepec
            { 61, (16.7625, -93.3742) },  // Ocozocoautla de Espinosa
            { 62, (17.4167, -93.3333) },  // Ostuacán
            { 63, (16.9333, -93.0833) },  // Osumacinta
            { 64, (16.7833, -92.3500) },  // Oxchuc
            { 65, (17.5095, -91.9825) },  // Palenque
            { 66, (17.0000, -92.4667) },  // Pantelhó
            { 67, (17.2000, -93.0500) },  // Pantepec
            { 68, (17.5056, -93.1189) },  // Pichucalco
            { 69, (15.6833, -93.2167) },  // Pijijiapan
            { 70, (15.4167, -92.2833) },  // El Porvenir
            { 71, (15.2167, -92.5833) },  // Villa Comaltitlán
            { 72, (17.1667, -92.9000) },  // Pueblo Nuevo Solistahuacán
            { 73, (17.2000, -93.0000) },  // Rayón
            { 74, (17.8639, -93.1556) },  // Reforma
            { 75, (16.3667, -92.3667) },  // Las Rosas
            { 76, (17.2833, -92.5500) },  // Sabanilla
            { 77, (17.5500, -92.3500) },  // Salto de Agua
            { 78, (16.7370, -92.6376) },  // San Cristóbal de Las Casas
            { 79, (16.8722, -93.2056) },  // San Fernando
            { 80, (15.5500, -92.3333) },  // Siltepec
            { 81, (17.1333, -92.7167) },  // Simojovel
            { 82, (17.0333, -92.3333) },  // Sitalá
            { 83, (16.1667, -92.3500) },  // Socoltenango
            { 84, (17.3167, -93.0333) },  // Solosuchiapa
            { 85, (16.8833, -92.9167) },  // Soyaló
            { 86, (16.6250, -93.1000) },  // Suchiapa
            { 87, (14.5500, -92.2167) },  // Suchiate
            { 88, (17.5000, -93.2333) },  // Sunuapa
            { 89, (14.9041, -92.2655) },  // Tapachula
            { 90, (17.2500, -93.1167) },  // Tapalapa
            { 91, (17.2833, -93.0167) },  // Tapilula
            { 92, (17.1333, -93.3833) },  // Tecpatán
            { 93, (16.8167, -92.5000) },  // Tenejapa
            { 94, (16.5417, -92.4750) },  // Teopisca
            { 95, (17.3000, -92.4333) },  // Tila
            { 96, (16.0906, -93.7533) },  // Tonalá
            { 97, (16.5500, -92.6833) },  // Totolapa
            { 98, (16.1167, -92.0500) },  // La Trinitaria
            { 99, (17.2833, -92.3167) },  // Tumbalá
            { 100, (14.9333, -92.1667) }, // Tuxtla Chico
            { 101, (16.7569, -93.1292) }, // Tuxtla Gutiérrez
            { 102, (15.1500, -92.4167) }, // Tuzantán
            { 103, (16.1833, -92.2167) }, // Tzimol
            { 104, (15.0667, -92.0833) }, // Unión Juárez
            { 105, (16.3333, -92.5667) }, // Venustiano Carranza
            { 106, (16.1833, -93.2667) }, // Villa Corzo
            { 107, (16.2333, -93.2694) }, // Villaflores
            { 108, (17.1733, -92.3339) }, // Yajalón
            { 109, (16.6000, -92.7333) }, // San Lucas
            { 110, (16.7583, -92.7222) }, // Zinacantán
            { 111, (16.9167, -92.3667) }, // San Juan Cancuc
            { 112, (16.9167, -92.6833) }, // Aldama
            { 113, (16.5167, -90.5167) }, // Benemérito de las Américas
            { 114, (16.1333, -91.2833) }, // Maravilla Tenejapa
            { 115, (16.1833, -90.7500) }, // Marqués de Comillas
            { 116, (15.6667, -92.6333) }, // Montecristo de Guerrero
            { 117, (17.1333, -92.8000) }, // San Andrés Duraznal
            { 118, (16.9333, -92.7167) }, // Santiago el Pinar
            { 119, (15.6167, -92.5667) }, // Capitán Luis Ángel Vidal
            { 120, (17.2167, -92.9500) }, // Rincón Chamula San Pedro
            { 121, (16.3667, -93.0000) }, // El Parral
            { 122, (16.5167, -92.9167) }, // Emiliano Zapata
            { 123, (17.1167, -93.5833) }, // Mezcalapa
            { 124, (15.4833, -92.3833) }  // Honduras de la Sierra
        };

        // Name-based lookups with normalized keywords
        private static readonly List<(string Keyword, double Lat, double Lng)> NamedLocations = new()
        {
            ("SAN CRISTOBAL", 16.7370, -92.6376),
            ("SCLC", 16.7370, -92.6376),
            ("TUXTLA GUTIERREZ", 16.7569, -93.1292),
            ("TUXTLA", 16.7569, -93.1292),
            ("TAPACHULA", 14.9041, -92.2655),
            ("COMITAN", 16.2510, -92.1342),
            ("PALENQUE", 17.5095, -91.9825),
            ("TONALA", 16.0906, -93.7533),
            ("VILLAFLORES", 16.2333, -93.2694),
            ("CHIAPA DE CORZO", 16.7083, -93.0139),
            ("OCOSINGO", 16.9056, -91.0944),
            ("PICHUCALCO", 17.5056, -93.1189),
            ("REFORMA", 17.8639, -93.1556),
            ("BERRIOZABAL", 16.7972, -93.2722),
            ("CINTALAPA", 16.6989, -93.7203),
            ("ARRIAGA", 16.2367, -93.9028),
            ("HUIXTLA", 15.1417, -92.4667),
            ("MOTOZINTLA", 15.3667, -92.2500),
            ("MARGARITAS", 16.3167, -91.9833),
            ("TEOPISCA", 16.5417, -92.4750),
            ("VENUSTIANO CARRANZA", 16.3333, -92.5667),
            ("YAJALON", 17.1733, -92.3339),
            ("SAN FERNANDO", 16.8722, -93.2056),
            ("SUCHIAPA", 16.6250, -93.1000),
            ("OCOZOCOAUTLA", 16.7625, -93.3742),
            ("COITA", 16.7625, -93.3742),
            ("VILLA CORZO", 16.1833, -93.2667),
            ("CHILON", 17.1167, -92.2833),
            ("SALTO DE AGUA", 17.5500, -92.3500),
            ("TILA", 17.3000, -92.4333),
            ("SIMOJOVEL", 17.1333, -92.7167),
            ("BOCHIL", 16.9961, -92.9150),
            ("PIJIJIAPAN", 15.6833, -93.2167),
            ("MAPASTEPEC", 15.4333, -92.9000),
            ("ESCUINTLA", 15.3167, -92.6500),
            ("ACAPETAHUA", 15.2792, -92.6908),
            ("TUXTLA CHICO", 14.9333, -92.1667),
            ("CATAZAJA", 17.7317, -92.0194),
            ("CHAMULA", 16.7869, -92.6881),
            ("ZINACANTAN", 16.7583, -92.7222),
            ("COATZACOALCOS", 18.1500, -94.4333),
            ("VILLAHERMOSA", 17.9892, -92.9281)
        };

        private static string RemoveAccents(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return string.Empty;
            var normalized = text.Normalize(NormalizationForm.FormD);
            var sb = new StringBuilder();
            foreach (var c in normalized)
            {
                var unicodeCategory = CharUnicodeInfo.GetUnicodeCategory(c);
                if (unicodeCategory != UnicodeCategory.NonSpacingMark)
                {
                    sb.Append(c);
                }
            }
            return sb.ToString().Normalize(NormalizationForm.FormC).ToUpperInvariant();
        }

        public static (double Lat, double Lng) GetCoordinates(int? cveMunicipio, string? nombreMunicipio, int? seedId = null)
        {
            double baseLat = 16.7569;
            double baseLng = -93.1292; // Default to Tuxtla Gutiérrez
            bool found = false;

            // 1. Try matching by Name first (most reliable when municipality name is known)
            if (!string.IsNullOrWhiteSpace(nombreMunicipio))
            {
                string cleanName = RemoveAccents(nombreMunicipio);
                foreach (var entry in NamedLocations)
                {
                    if (cleanName.Contains(entry.Keyword))
                    {
                        baseLat = entry.Lat;
                        baseLng = entry.Lng;
                        found = true;
                        break;
                    }
                }
            }

            // 2. If not found by name, try matching by CveMunicipio ID
            if (!found && cveMunicipio.HasValue)
            {
                int id = cveMunicipio.Value;
                if (MunicipalityById.TryGetValue(id, out var coords))
                {
                    baseLat = coords.Lat;
                    baseLng = coords.Lng;
                    found = true;
                }
            }

            // 3. Apply subtle micro-offset (50 - 250 meters) if seedId is provided (e.g. Vacancy ID)
            // so individual pins in the same city are distinguishable and don't completely overlap
            if (seedId.HasValue && seedId.Value > 0)
            {
                int s = seedId.Value;
                double jLat = ((s % 11) - 5) * 0.0012;
                double jLng = (((s / 11) % 11) - 5) * 0.0012;
                return (Math.Round(baseLat + jLat, 5), Math.Round(baseLng + jLng, 5));
            }

            return (Math.Round(baseLat, 5), Math.Round(baseLng, 5));
        }

        public static double CalculateDistanceKm(double lat1, double lng1, double lat2, double lng2)
        {
            const double R = 6371; // Earth's radius in km
            double dLat = (lat2 - lat1) * Math.PI / 180.0;
            double dLon = (lng2 - lng1) * Math.PI / 180.0;
            double a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                       Math.Cos(lat1 * Math.PI / 180.0) * Math.Cos(lat2 * Math.PI / 180.0) *
                       Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
            double c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1.0 - a));
            return Math.Round(R * c, 1);
        }
    }
}
