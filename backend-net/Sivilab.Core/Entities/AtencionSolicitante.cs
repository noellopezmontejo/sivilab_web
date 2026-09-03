using System;

namespace Sivilab.Core.Entities
{
    public class AtencionSolicitante
    {
        public int CveAtencion { get; set; }
        public int? CveSolicitante { get; set; }
        public int? CveUser { get; set; }
        public string? CveUserCanalizo { get; set; }
        public DateTime? FechaCanalizado { get; set; }
        public string? Consejera { get; set; }
        public int? CveUserCambio { get; set; }
        public DateTime? FechaCambio { get; set; }
        public int? CveHorario { get; set; }
        public DateTime? Fecha { get; set; }
        public int? CveUnOperativa { get; set; }
        public int? CveEstatusCita { get; set; }
        public int? CveTipoCita { get; set; }
        public int? CveTipoSolicitante { get; set; }
        public int? CveProcedencia { get; set; }
        public short? Registrado { get; set; }
        public TimeSpan? TiempoAtencion { get; set; }
        public string? TiempoInicial { get; set; }
        public string? TiempoFinal { get; set; }
        public DateTime? FechaRegistro { get; set; }
        public int? CveEvento { get; set; }
        public int? ChkEvento { get; set; }
        public int? ChkTaller { get; set; }
        public DateTime? FechaTaller { get; set; }
        public int? CveUserEnvioTaller { get; set; }
        public int? CveSolicitud { get; set; }
        public string? Hora { get; set; }
        public int? CveOrigenAtencion { get; set; }
        public int? CveExpediente { get; set; }

        // Navigation
        public virtual Solicitante? Solicitante { get; set; }
        public virtual User? Consejero { get; set; }
    }
}
