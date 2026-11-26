using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace Sivilab.Core.DTOs.Buet
{
    public static class BuetTiposEvento
    {
        // BUET -> SIVILAB
        public const string EMPRESA_VALIDACION_SOLICITADA = "EMPRESA_VALIDACION_SOLICITADA";
        public const string CANDIDATO_VALIDACION_SOLICITADA = "CANDIDATO_VALIDACION_SOLICITADA";
        public const string VACANTE_VALIDACION_SOLICITADA = "VACANTE_VALIDACION_SOLICITADA";
        public const string POSTULACION_CREADA = "POSTULACION_CREADA";

        // SIVILAB -> BUET
        public const string EMPRESA_MIGRADA_DESDE_SIVILAB = "EMPRESA_MIGRADA_DESDE_SIVILAB";
        public const string EMPRESA_SELLO_FEDERAL_ASIGNADO = "EMPRESA_SELLO_FEDERAL_ASIGNADO";
        public const string CANDIDATO_MIGRADA_DESDE_SIVILAB = "CANDIDATO_MIGRADA_DESDE_SIVILAB";
        public const string VACANTE_MIGRADA_DESDE_SIVILAB = "VACANTE_MIGRADA_DESDE_SIVILAB";
        public const string POSTULACION_ESTADO_ACTUALIZADO = "POSTULACION_ESTADO_ACTUALIZADO";
    }

    public static class BuetEstadosValidacion
    {
        public const string PENDIENTE = "PENDIENTE";
        public const string EN_REVISION = "EN_REVISION";
        public const string INFO_REQUERIDA = "INFO_REQUERIDA";
        public const string APROBADA = "APROBADA";
        public const string RECHAZADA = "RECHAZADA";
        public const string VETADA = "VETADA";
    }

    public class OutboxEventEnvelopeDto
    {
        [JsonPropertyName("correlationId")]
        public string CorrelationId { get; set; } = Guid.NewGuid().ToString();

        [JsonPropertyName("tipoEvento")]
        public string TipoEvento { get; set; } = string.Empty;

        [JsonPropertyName("tipoEntidad")]
        public string TipoEntidad { get; set; } = string.Empty;

        [JsonPropertyName("entidadIdOrigen")]
        public string EntidadIdOrigen { get; set; } = string.Empty;

        [JsonPropertyName("sistemaOrigen")]
        public string SistemaOrigen { get; set; } = "SIVILAB";

        [JsonPropertyName("sistemaDestino")]
        public string SistemaDestino { get; set; } = "BUET";

        [JsonPropertyName("versionContrato")]
        public string VersionContrato { get; set; } = "1.0";

        [JsonPropertyName("payload")]
        public object Payload { get; set; } = new { };
    }

    public class SivilabValidacionResponseDto
    {
        [JsonPropertyName("correlationId")]
        public string CorrelationId { get; set; } = string.Empty;

        [JsonPropertyName("estadoValidacion")]
        public string EstadoValidacion { get; set; } = BuetEstadosValidacion.PENDIENTE;

        [JsonPropertyName("entidadIdSivilab")]
        public string? EntidadIdSivilab { get; set; }

        [JsonPropertyName("motivoRechazo")]
        public string? MotivoRechazo { get; set; }
    }

    public class BuetEmpresaContractPayload
    {
        [JsonPropertyName("id")]
        public string Id { get; set; } = string.Empty; // UUID (NoEmpresa)

        [JsonPropertyName("nombre")]
        public string Nombre { get; set; } = string.Empty;

        [JsonPropertyName("nombre_legal")]
        public string? NombreLegal { get; set; }

        [JsonPropertyName("rfc")]
        public string Rfc { get; set; } = string.Empty;

        [JsonPropertyName("actividad_economica_id")]
        public int ActividadEconomicaId { get; set; } = 1;

        [JsonPropertyName("tamaño_empresa_id")]
        public int TamanoEmpresaId { get; set; } = 1;

        [JsonPropertyName("estado_id")]
        public int EstadoId { get; set; } = 7;

        [JsonPropertyName("municipio_id")]
        public int MunicipioId { get; set; } = 7101;

        [JsonPropertyName("direccion_fiscal")]
        public string DireccionFiscal { get; set; } = string.Empty;

        [JsonPropertyName("codigo_postal")]
        public string CodigoPostal { get; set; } = string.Empty;

        [JsonPropertyName("colonia")]
        public string? Colonia { get; set; }

        [JsonPropertyName("telefono_empresa")]
        public string TelefonoEmpresa { get; set; } = string.Empty;

        [JsonPropertyName("email_empresa")]
        public string EmailEmpresa { get; set; } = string.Empty;

        [JsonPropertyName("nombre_rep_legal")]
        public string? NombreRepLegal { get; set; }

        [JsonPropertyName("puesto_rep_legal")]
        public string? PuestoRepLegal { get; set; }

        [JsonPropertyName("telefono_rep_legal")]
        public string? TelefonoRepLegal { get; set; }

        [JsonPropertyName("email_rep_legal")]
        public string? EmailRepLegal { get; set; }

        [JsonPropertyName("nombre_contacto_rh")]
        public string NombreContactoRh { get; set; } = string.Empty;

        [JsonPropertyName("puesto_contacto_rh")]
        public string PuestoContactoRh { get; set; } = string.Empty;

        [JsonPropertyName("telefono_contacto_th")]
        public string TelefonoContactoTh { get; set; } = string.Empty;

        [JsonPropertyName("email_contacto_rh")]
        public string EmailContactoRh { get; set; } = string.Empty;

        [JsonPropertyName("horario_entrevista")]
        public string? HorarioEntrevista { get; set; }

        [JsonPropertyName("dias_entrevistas")]
        public string? DiasEntrevistas { get; set; }

        [JsonPropertyName("folio_siisne")]
        public string? FolioSiisne { get; set; }

        [JsonPropertyName("estatus_empresa")]
        public string EstatusEmpresa { get; set; } = "ACTIVO";

        [JsonPropertyName("fecha_registro")]
        public string FechaRegistro { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");

        [JsonPropertyName("fecha_actualizacion")]
        public string FechaActualizacion { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");
    }

    public class BuetCandidatoContractPayload
    {
        [JsonPropertyName("id")]
        public string Id { get; set; } = string.Empty; // UUID (NoCandidato)

        [JsonPropertyName("curp")]
        public string Curp { get; set; } = string.Empty;

        [JsonPropertyName("rfc")]
        public string? Rfc { get; set; }

        [JsonPropertyName("nombre")]
        public string Nombre { get; set; } = string.Empty;

        [JsonPropertyName("apellido_paterno")]
        public string ApellidoPaterno { get; set; } = string.Empty;

        [JsonPropertyName("apellido_materno")]
        public string? ApellidoMaterno { get; set; }

        [JsonPropertyName("fecha_nacimiento")]
        public string FechaNacimiento { get; set; } = "1990-01-01";

        [JsonPropertyName("sexo_id")]
        public int SexoId { get; set; } = 1;

        [JsonPropertyName("estado_civil_id")]
        public int EstadoCivilId { get; set; } = 1;

        [JsonPropertyName("nacionalidad_id")]
        public int NacionalidadId { get; set; } = 1;

        [JsonPropertyName("estado_id")]
        public int EstadoId { get; set; } = 7;

        [JsonPropertyName("municipio_id")]
        public int MunicipioId { get; set; } = 7101;

        [JsonPropertyName("escolaridad_id")]
        public int EscolaridadId { get; set; } = 4;

        [JsonPropertyName("carrera_id")]
        public int? CarreraId { get; set; }

        [JsonPropertyName("estatus_estudio_id")]
        public int EstatusEstudioId { get; set; } = 1;

        [JsonPropertyName("licencia_manejo_id")]
        public int? LicenciaManejoId { get; set; }

        [JsonPropertyName("direccion_completa")]
        public string DireccionCompleta { get; set; } = string.Empty;

        [JsonPropertyName("colonia")]
        public string Colonia { get; set; } = string.Empty;

        [JsonPropertyName("codigo_postal")]
        public string CodigoPostal { get; set; } = string.Empty;

        [JsonPropertyName("telefono")]
        public string Telefono { get; set; } = string.Empty;

        [JsonPropertyName("email")]
        public string Email { get; set; } = string.Empty;

        [JsonPropertyName("experiencia_años")]
        public int ExperienciaAnios { get; set; } = 0;

        [JsonPropertyName("habilidades_json")]
        public List<object> HabilidadesJson { get; set; } = new();

        [JsonPropertyName("idiomas_json")]
        public List<object> IdiomasJson { get; set; } = new();

        [JsonPropertyName("vehiculo_disponible")]
        public bool VehiculoDisponible { get; set; }

        [JsonPropertyName("disponibilidad_movilidad")]
        public bool DisponibilidadMovilidad { get; set; }

        [JsonPropertyName("disponibilidad_radicar")]
        public bool DisponibilidadRadicar { get; set; }

        [JsonPropertyName("dependencia_economica")]
        public int DependenciaEconomica { get; set; } = 0;

        [JsonPropertyName("discapacidad")]
        public bool Discapacidad { get; set; }

        [JsonPropertyName("tipo_discapacidad")]
        public string? TipoDiscapacidad { get; set; }

        [JsonPropertyName("otra_discapacidad")]
        public string? OtraDiscapacidad { get; set; }

        [JsonPropertyName("fecha_registro")]
        public string FechaRegistro { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");

        [JsonPropertyName("fecha_actualizacion")]
        public string FechaActualizacion { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");
    }

    public class BuetVacanteContractPayload
    {
        [JsonPropertyName("id")]
        public string Id { get; set; } = string.Empty; // UUID (NoVacante)

        [JsonPropertyName("folio")]
        public string Folio { get; set; } = string.Empty;

        [JsonPropertyName("empresa_id")]
        public string EmpresaId { get; set; } = string.Empty; // UUID (NoEmpresa)

        [JsonPropertyName("ocupacion_id")]
        public int OcupacionId { get; set; } = 1;

        [JsonPropertyName("tipo_empleo_id")]
        public int TipoEmpleoId { get; set; } = 1;

        [JsonPropertyName("turno_id")]
        public int TurnoId { get; set; } = 1;

        [JsonPropertyName("escolaridad_min")]
        public int EscolaridadMin { get; set; } = 1;

        [JsonPropertyName("escolaridad_max")]
        public int EscolaridadMax { get; set; } = 8;

        [JsonPropertyName("sexo_id")]
        public int SexoId { get; set; } = 3;

        [JsonPropertyName("estado_civil_id")]
        public int EstadoCivilId { get; set; } = 3;

        [JsonPropertyName("experiencia_id")]
        public int ExperienciaId { get; set; } = 1;

        [JsonPropertyName("licencia_manejo_id")]
        public int? LicenciaManejoId { get; set; }

        [JsonPropertyName("puesto_nombre")]
        public string PuestoNombre { get; set; } = string.Empty;

        [JsonPropertyName("plaza_disponible")]
        public int PlazaDisponible { get; set; } = 1;

        [JsonPropertyName("salario_mensual")]
        public decimal SalarioMensual { get; set; }

        [JsonPropertyName("horario_de")]
        public string HorarioDe { get; set; } = "09:00";

        [JsonPropertyName("horario_a")]
        public string HorarioA { get; set; } = "18:00";

        [JsonPropertyName("edad_minima")]
        public int EdadMinima { get; set; } = 18;

        [JsonPropertyName("edad_maxima")]
        public int EdadMaxima { get; set; } = 65;

        [JsonPropertyName("estatura_req")]
        public decimal? EstaturaReq { get; set; }

        [JsonPropertyName("disp_viajar")]
        public bool DispViajar { get; set; }

        [JsonPropertyName("disp_residencia")]
        public bool DispResidencia { get; set; }

        [JsonPropertyName("req_pasaporte")]
        public bool ReqPasaporte { get; set; }

        [JsonPropertyName("re_cartilla_militar")]
        public bool ReCartillaMilitar { get; set; }

        [JsonPropertyName("descripcion_act")]
        public string DescripcionAct { get; set; } = string.Empty;

        [JsonPropertyName("otros_requisitos")]
        public string? OtrosRequisitos { get; set; }

        [JsonPropertyName("prestaciones_ley")]
        public bool PrestacionesLey { get; set; } = true;

        [JsonPropertyName("otras_prestaciones")]
        public string? OtrasPrestaciones { get; set; }

        [JsonPropertyName("discapacitados")]
        public bool Discapacitados { get; set; }

        [JsonPropertyName("tipo_discapacidad")]
        public string? TipoDiscapacidad { get; set; }

        [JsonPropertyName("fecha_registro")]
        public string FechaRegistro { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");

        [JsonPropertyName("fecha_vigencia")]
        public string FechaVigencia { get; set; } = DateTime.UtcNow.AddDays(30).ToString("yyyy-MM-ddTHH:mm:ss.fffZ");

        [JsonPropertyName("estado_vacante")]
        public string EstadoVacante { get; set; } = "ABIERTA";
    }

    public class BuetPostulacionContractPayload
    {
        [JsonPropertyName("id")]
        public string Id { get; set; } = string.Empty; // UUID (NoPostulacion)

        [JsonPropertyName("vacante_id")]
        public string VacanteId { get; set; } = string.Empty; // UUID (NoVacante)

        [JsonPropertyName("candidato_id")]
        public string CandidatoId { get; set; } = string.Empty; // UUID (NoCandidato)

        [JsonPropertyName("fecha_postulacion")]
        public string FechaPostulacion { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");

        [JsonPropertyName("estatus_postulacion")]
        public string EstatusPostulacion { get; set; } = "ENVIADO";

        [JsonPropertyName("origen_postulacion")]
        public string OrigenPostulacion { get; set; } = "SIVILAB";

        [JsonPropertyName("motivo_rechazo")]
        public string? MotivoRechazo { get; set; }
    }
}
