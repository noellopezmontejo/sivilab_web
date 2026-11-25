using Microsoft.EntityFrameworkCore;
using Sivilab.Core.Entities;

namespace Sivilab.Infrastructure.Data
{
    public class SivilabDbContext : DbContext
    {
        public SivilabDbContext(DbContextOptions<SivilabDbContext> options) : base(options)
        {
        }

        public DbSet<Role> Roles { get; set; } = null!;
        public DbSet<UsuarioRole> UsuarioRoles { get; set; } = null!;
        public DbSet<RefreshToken> RefreshTokens { get; set; } = null!;
        public DbSet<UsuarioActivo> UsuariosActivos { get; set; } = null!;
        public DbSet<Solicitante> Solicitantes { get; set; } = null!;
        public DbSet<CatEmpresa> Empresas { get; set; } = null!;
        public DbSet<Vacante> Vacantes { get; set; } = null!;
        public DbSet<Solicitud> Solicitudes { get; set; } = null!;
        public DbSet<SolicitudHabilidad> SolicitudHabilidades { get; set; } = null!;
        public DbSet<SolicitudModalidad> SolicitudModalidades { get; set; } = null!;
        public DbSet<VacanteModalidad> VacanteModalidades { get; set; } = null!;
        public DbSet<MatchingScore> MatchingScores { get; set; } = null!;
        public DbSet<PostulacionEstatus> PostulacionEstatus { get; set; } = null!;
        public DbSet<EnvioSeguimiento> EnvioSeguimientos { get; set; } = null!;
        public DbSet<CatEscolaridad> CatEscolaridades { get; set; } = null!;
        public DbSet<CatMunicipio> CatMunicipios { get; set; } = null!;
        public DbSet<CatOcupacion> CatOcupaciones { get; set; } = null!;
        public DbSet<User> Users { get; set; } = null!;
        public DbSet<AccesoWeb> AccesosWeb { get; set; } = null!;
        public DbSet<CitaSolicitante> CitasSolicitante { get; set; } = null!;
        public DbSet<EventoDetalleSolicitante> EventoDetallesSolicitante { get; set; } = null!;
        public DbSet<EventoDetalleOferta> EventoDetallesOferta { get; set; } = null!;
        public DbSet<AtencionSolicitante> AtencionesSolicitante { get; set; } = null!;
        public DbSet<SolicitanteObservacion> SolicitantesObservacion { get; set; } = null!;
        public DbSet<ColocacionDetalle> ColocacionesDetalle { get; set; } = null!;
        public DbSet<CausaEnvio> CausasEnvio { get; set; } = null!;
        public DbSet<CatCausa> CatCausa { get; set; } = null!;
        public DbSet<CatClasificacionOcupacion> CatClasificacionOcupacion { get; set; } = null!;
        public DbSet<DetalleClasificacionOcupacion> DetalleClasificacionOcupacion { get; set; } = null!;
        public DbSet<SeguimientoPostColocacion> SeguimientosPostColocacion { get; set; } = null!;
        public DbSet<KpiDashboard> KpiDashboards { get; set; } = null!;
        public DbSet<CatUnOperativa> CatUnOperativas { get; set; } = null!;
        public DbSet<CatTipoCita> CatTiposCitas { get; set; } = null!;
        public DbSet<Evento> Eventos { get; set; } = null!;
        public DbSet<IdiomaVac> IdiomaVac { get; set; } = null!;
        public DbSet<CatOrigenCita> CatOrigenesCitas { get; set; } = null!;
        public DbSet<CatEstatusCita> CatEstatusCitas { get; set; } = null!;
        public DbSet<CatProgramas> CatProgramas { get; set; } = null!;
        public DbSet<DiscapacidadVac> DiscapacidadesVacante { get; set; } = null!;
        public DbSet<DiccionarioOcupacion> DiccionarioOcupacion { get; set; } = null!;
        public DbSet<c_Pais> Paises { get; set; } = null!;
        public DbSet<c_Estado> Estados { get; set; } = null!;
        public DbSet<c_Municipio> Municipios { get; set; } = null!;
        public DbSet<c_CP> CPs { get; set; } = null!;
        public DbSet<c_Colonia> Colonias { get; set; } = null!;
        public DbSet<CatEscuela> CatEscuelas { get; set; } = null!;
        public DbSet<CatCarrera> CatCarreras { get; set; } = null!;
        public DbSet<CatEscyCarr> CatEscyCarr { get; set; } = null!;
        public DbSet<CatEscolaridadPrimeraInfancia> CatEscolaridadPrimeraInfancia { get; set; } = null!;
        public DbSet<SolicitantePrimeraInfancia> SolicitantePrimeraInfancia { get; set; } = null!;
        public DbSet<CatGrupoAE> CatGrupoAE { get; set; } = null!;
        public DbSet<CatTipoAE> CatTipoAE { get; set; } = null!;
        public DbSet<CatDiscapacidad> CatDiscapacidad { get; set; } = null!;
        public DbSet<DiscapacidadSol> DiscapacidadSol { get; set; } = null!;
        public DbSet<SolicitanteExperiencia> SolicitantesExperiencia { get; set; } = null!;
        public DbSet<ReporteConfiguracion> ReporteConfiguraciones { get; set; } = null!;
        public DbSet<NotificacionConsejero> NotificacionesConsejeros { get; set; } = null!;
        public DbSet<MensajeInterno> MensajesInternos { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<MensajeInterno>(entity =>
            {
                entity.ToTable("MensajeInterno");
                entity.HasKey(e => e.Id);
            });

            modelBuilder.Entity<NotificacionConsejero>(entity =>
            {
                entity.ToTable("NotificacionConsejero");
                entity.HasKey(e => e.Id);
            });

            modelBuilder.Entity<ReporteConfiguracion>(entity =>
            {
                entity.ToTable("ReportesConfiguracion");
                entity.HasKey(e => e.Clave);
                entity.Property(e => e.Clave).HasMaxLength(50);
                entity.Property(e => e.Nombre).HasMaxLength(150);
                entity.Property(e => e.PlecaPosicion).HasMaxLength(20).HasDefaultValue("PIE");
            });

            // Mapear vista unificada como entidad con llave compuesta
            modelBuilder.Entity<UsuarioActivo>(entity =>
            {
                entity.ToView("vw_UsuariosActivos");
                entity.HasKey(u => new { u.Id, u.UserType });
            });

            modelBuilder.Entity<Role>(entity =>
            {
                entity.ToTable("Roles");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Nombre).HasMaxLength(50).IsRequired();
            });

            modelBuilder.Entity<UsuarioRole>(entity =>
            {
                entity.ToTable("UsuarioRoles");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.UserType).HasMaxLength(20).IsRequired();

                entity.HasOne(d => d.Role)
                      .WithMany()
                      .HasForeignKey(d => d.RoleId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<RefreshToken>(entity =>
            {
                entity.ToTable("RefreshTokens");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Token).HasMaxLength(255).IsRequired();
                entity.Property(e => e.UserType).HasMaxLength(20).IsRequired();
            });

            // Legacy and New Table Mappings for Candidate Job Board
            modelBuilder.Entity<Solicitante>(entity =>
            {
                entity.ToTable("Solicitante", tb => tb.HasTrigger("Solicitante_Trigger"));
                entity.HasKey(e => e.CveSolicitante);
                entity.Property(e => e.CveEscolaridad).HasColumnType("decimal(10,0)");
                entity.Property(e => e.CveEstado).HasColumnType("decimal(10,0)");
                entity.Property(e => e.CveMunicipio).HasColumnType("decimal(10,0)");
                entity.Property(e => e.CveLocalidad).HasColumnType("decimal(10,0)");
                entity.Property(e => e.NoCandidato).HasMaxLength(50);
            });

            modelBuilder.Entity<CatEmpresa>(entity =>
            {
                entity.ToTable("CatEmpresa", tb => tb.HasTrigger("CatEmpresa_Trigger"));
                entity.HasKey(e => e.CveEmpresa);
                entity.Property(e => e.CveEstados).HasColumnType("decimal(10,0)");
                entity.Property(e => e.CveMunicipios).HasColumnType("decimal(10,0)");
                entity.Property(e => e.CveLocalidad).HasColumnType("decimal(10,0)");
                entity.Property(e => e.NoEmpresa).HasMaxLength(50);
            });

            modelBuilder.Entity<Vacante>(entity =>
            {
                entity.ToTable("Vacantes", tb => tb.HasTrigger("Vacantes_Trigger"));
                entity.HasKey(e => e.CveVacante);
                entity.Property(e => e.NoVacante).HasMaxLength(50);
                entity.Property(e => e.CveOcupacion).HasColumnType("decimal(10,2)");
                entity.Property(e => e.Salario).HasColumnType("decimal(10,2)");
                entity.Property(e => e.ResumenOferta).HasColumnType("nvarchar(max)");
                entity.Property(e => e.DocumentoAcredita).HasColumnType("nvarchar(100)");
                entity.Property(e => e.Actividades).HasColumnType("nvarchar(max)");
                entity.Property(e => e.Habilidades).HasColumnType("nvarchar(max)");
                entity.Property(e => e.Competencias).HasColumnType("nvarchar(max)");
                entity.Property(e => e.DiasLaboralesTipo).HasColumnType("nvarchar(50)");
                entity.Property(e => e.AclaracionesHorario).HasColumnType("nvarchar(max)");
                entity.Property(e => e.UsuarioCancelacion).HasColumnType("nvarchar(150)");
                entity.Property(e => e.MotivoCancelacion).HasColumnType("nvarchar(max)");
                // Fecha_dt is a computed column — EF Core must never attempt to write it
                entity.Property(e => e.Fecha_dt).HasComputedColumnSql("CONVERT(date, Fecha)", stored: true);

                entity.HasOne(d => d.Empresa)
                      .WithMany(p => p.Vacantes)
                      .HasForeignKey(d => d.CveEmpresa)
                      .OnDelete(DeleteBehavior.SetNull);
            });


            modelBuilder.Entity<SolicitudHabilidad>(entity =>
            {
                entity.ToTable("SolicitudHabilidades");
                entity.HasKey(e => e.Id);

                entity.HasOne(d => d.Solicitante)
                      .WithMany(p => p.SolicitudHabilidades)
                      .HasForeignKey(d => d.IdSolicitud)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<SolicitudModalidad>(entity =>
            {
                entity.ToTable("SolicitudModalidad");
                entity.HasKey(e => e.Id);

                entity.HasOne(d => d.Solicitante)
                      .WithMany(p => p.SolicitudModalidades)
                      .HasForeignKey(d => d.IdSolicitud)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<VacanteModalidad>(entity =>
            {
                entity.ToTable("VacanteModalidad");
                entity.HasKey(e => e.Id);

                entity.HasOne(d => d.Vacante)
                      .WithMany(p => p.VacanteModalidades)
                      .HasForeignKey(d => d.IdVacante)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<DiscapacidadVac>(entity =>
            {
                entity.ToTable("DiscapacidadVac");
                entity.HasKey(e => e.CveDiscapacidadVac);

                entity.HasOne<Vacante>()
                      .WithMany(p => p.Discapacidades)
                      .HasForeignKey(d => d.CveVacante)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<IdiomaVac>(entity =>
            {
                entity.ToTable("IdiomaVac");
                entity.HasKey(e => e.CveIdiomaVac);

                entity.HasOne(d => d.Vacante)
                      .WithMany(p => p.IdiomasVacante)
                      .HasForeignKey(d => d.CveVacante)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<MatchingScore>(entity =>
            {
                entity.ToTable("MatchingScore");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.ScorePuesto).HasColumnType("decimal(5,2)");
                entity.Property(e => e.ScoreOcupacion).HasColumnType("decimal(5,2)");
                entity.Property(e => e.ScoreExperiencia).HasColumnType("decimal(5,2)");
                entity.Property(e => e.ScoreActividades).HasColumnType("decimal(5,2)");
                entity.Property(e => e.ScoreCompetencias).HasColumnType("decimal(5,2)");
                entity.Property(e => e.ScoreEscolaridad).HasColumnType("decimal(5,2)");
                entity.Property(e => e.ScoreTotal).HasColumnType("decimal(5,2)");

                entity.HasOne(d => d.Solicitante)
                      .WithMany(p => p.MatchingScores)
                      .HasForeignKey(d => d.IdSolicitud)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(d => d.Vacante)
                      .WithMany(p => p.MatchingScores)
                      .HasForeignKey(d => d.IdVacante)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<PostulacionEstatus>(entity =>
            {
                entity.ToTable("PostulacionEstatus");
                entity.HasKey(e => e.Id);
            });

            modelBuilder.Entity<EnvioSeguimiento>(entity =>
            {
                entity.ToTable("EnvioSeguimiento", tb => tb.HasTrigger("trg_EnvioSeguimiento_any"));
                entity.HasKey(e => e.CveEnvio);

                entity.HasOne(d => d.Solicitante)
                      .WithMany(p => p.EnvioSeguimientos)
                      .HasForeignKey(d => d.CveSolicitante)
                      .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(d => d.Vacante)
                      .WithMany(p => p.EnvioSeguimientos)
                      .HasForeignKey(d => d.CveVacante)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<CatEscolaridad>(entity =>
            {
                entity.ToTable("CatEscolaridad");
                entity.HasKey(e => e.CveEscolaridad);
            });

            modelBuilder.Entity<CatMunicipio>(entity =>
            {
                entity.ToTable("CatMunicipios");
                entity.HasKey(e => e.CveMunicipios);
            });

            modelBuilder.Entity<CausaEnvio>(entity =>
            {
                entity.ToTable("CausasEnvio");
                entity.HasKey(e => new { e.CveEnvio, e.CveCausa });
            });

            modelBuilder.Entity<CatCausa>(entity =>
            {
                entity.ToTable("CatCausa");
                entity.HasKey(e => e.CveCausa);
            });

            modelBuilder.Entity<CatClasificacionOcupacion>(entity =>
            {
                entity.ToTable("CatClasificacionOcupacion");
                entity.HasKey(e => e.CveClasificacion);
            });

            modelBuilder.Entity<DetalleClasificacionOcupacion>(entity =>
            {
                entity.ToTable("DetalleClasificacionOcupacion");
                entity.HasKey(e => e.CveDetalleClasificacion);
            });

            modelBuilder.Entity<CatOcupacion>(entity =>
            {
                entity.ToTable("CatOcupacion");
                entity.HasKey(e => e.CveOcupacion);
                entity.Property(e => e.CveOcupacion).HasColumnType("decimal(10,2)");
                entity.Property(e => e.Salario).HasColumnType("decimal(10,0)");
            });

            modelBuilder.Entity<DiccionarioOcupacion>(entity =>
            {
                entity.ToTable("DiccionarioOcupacion");
                entity.HasKey(e => e.Id);
                
                entity.HasOne(d => d.Ocupacion)
                      .WithMany()
                      .HasForeignKey(d => d.CveOcupacion)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("Users");
                entity.HasKey(e => e.CveUser);
                entity.Property(e => e.UserName).HasColumnName("user_name").HasMaxLength(20).IsRequired();
                entity.Property(e => e.Password).HasColumnName("password").HasMaxLength(15).IsRequired();
                entity.Property(e => e.Nombre).HasMaxLength(50);
                entity.Property(e => e.Email).HasMaxLength(100);
                entity.Property(e => e.Rol).HasMaxLength(20);
                entity.Property(e => e.IdRol);
            });

            modelBuilder.Entity<AccesoWeb>(entity =>
            {
                entity.ToTable("Acceso_Web");
                entity.HasKey(e => e.CveAccesoWeb);
                entity.Property(e => e.Curp).HasMaxLength(18);
                entity.Property(e => e.Nombre).HasMaxLength(100);
                entity.Property(e => e.Paterrno).HasColumnName("Paterrno").HasMaxLength(100);
                entity.Property(e => e.Materno).HasMaxLength(100);
                entity.Property(e => e.UserName).HasMaxLength(100);
                entity.Property(e => e.Email).HasMaxLength(100);
                entity.Property(e => e.PasswordHash).HasMaxLength(256);
                entity.Property(e => e.ConfirmationCode).HasMaxLength(6);
                entity.Property(e => e.Role).HasMaxLength(50);
                entity.Ignore(e => e.Activo);
            });

            modelBuilder.Entity<CitaSolicitante>(entity =>
            {
                entity.ToTable("CitaSolicitante");
                entity.HasKey(e => e.CveCita);
                entity.HasOne(d => d.Solicitante)
                      .WithMany()
                      .HasForeignKey(d => d.CveSolicitante)
                      .OnDelete(DeleteBehavior.SetNull);
                entity.HasOne(d => d.Consejero)
                      .WithMany()
                      .HasForeignKey(d => d.CveUserConsejero)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<AtencionSolicitante>(entity =>
            {
                entity.ToTable("AtencionSolicitante");
                entity.HasKey(e => e.CveAtencion);
                entity.Property(e => e.CveUserCanalizo).HasMaxLength(10);
                entity.Property(e => e.Consejera).HasMaxLength(100);
                entity.Property(e => e.TiempoInicial).HasMaxLength(20);
                entity.Property(e => e.TiempoFinal).HasMaxLength(20);
                entity.Property(e => e.Hora).HasMaxLength(50);
                
                entity.HasOne(d => d.Solicitante)
                      .WithMany()
                      .HasForeignKey(d => d.CveSolicitante)
                      .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(d => d.Consejero)
                      .WithMany()
                      .HasForeignKey(d => d.CveUser)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<SolicitanteObservacion>(entity =>
            {
                entity.ToTable("SolicitanteObservacion");
                entity.HasKey(e => e.CveObservacion);
                entity.Property(e => e.Hora).HasMaxLength(50);

                entity.HasOne(d => d.Solicitante)
                      .WithMany()
                      .HasForeignKey(d => d.CveSolicitante)
                      .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(d => d.AtencionSolicitante)
                      .WithMany()
                      .HasForeignKey(d => d.CveAtencion)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<ColocacionDetalle>(entity =>
            {
                entity.ToTable("ColocacionDetalle");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.SalarioReal).HasColumnType("decimal(18,2)");
                entity.HasOne(d => d.EnvioSeguimiento)
                      .WithMany()
                      .HasForeignKey(d => d.IdEnvio)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<SeguimientoPostColocacion>(entity =>
            {
                entity.ToTable("SeguimientoPostColocacion");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.EstatusLaboral).HasMaxLength(50).IsRequired();
                
                entity.HasOne(d => d.ColocacionDetalle)
                      .WithMany()
                      .HasForeignKey(d => d.IdColocacion)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(d => d.Consejero)
                      .WithMany()
                      .HasForeignKey(d => d.IdConsejero)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<KpiDashboard>(entity =>
            {
                entity.ToTable("KPI_Dashboard");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.TasaColocacion).HasColumnType("decimal(5,2)");
            });

            modelBuilder.Entity<CatUnOperativa>(entity =>
            {
                entity.ToTable("CatUnOperativa");
                entity.HasKey(e => e.CveUnOperativa);
                entity.Property(e => e.Nombre).HasMaxLength(150);
            });

            modelBuilder.Entity<CatTipoCita>(entity =>
            {
                entity.ToTable("CatTipoCita");
                entity.HasKey(e => e.CveTipoCita);
                entity.Property(e => e.Descripcion).HasMaxLength(100);
            });

            modelBuilder.Entity<Evento>(entity =>
            {
                entity.ToTable("Eventos");
                entity.HasKey(e => e.CveEvento);
                entity.Property(e => e.Descripcion).HasMaxLength(200);
            });

            modelBuilder.Entity<CatOrigenCita>(entity =>
            {
                entity.ToTable("CatOrigenCita");
                entity.HasKey(e => e.CveOrigenCita);
                entity.Property(e => e.Descripcion).HasMaxLength(50);
            });

            modelBuilder.Entity<CatEstatusCita>(entity =>
            {
                entity.ToTable("CatEstatusCita");
                entity.HasKey(e => e.CveEstatusCita);
                entity.Property(e => e.Descripcion).HasMaxLength(50);
            });

            modelBuilder.Entity<CatProgramas>(entity =>
            {
                entity.ToTable("CatProgramas");
                entity.HasKey(e => e.CvePrograma);
                entity.Property(e => e.Descripcion).HasMaxLength(150);
            });
        }
    }
}
