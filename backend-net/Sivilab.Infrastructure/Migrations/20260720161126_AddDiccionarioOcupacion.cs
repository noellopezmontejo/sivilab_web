using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sivilab.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddDiccionarioOcupacion : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Acceso_Web",
                columns: table => new
                {
                    CveAccesoWeb = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Curp = table.Column<string>(type: "nvarchar(18)", maxLength: 18, nullable: true),
                    Nombre = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Paterrno = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Materno = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    UserName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    PasswordHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    IsEmailConfirmed = table.Column<bool>(type: "bit", nullable: true),
                    ConfirmationCode = table.Column<string>(type: "nvarchar(6)", maxLength: 6, nullable: true),
                    Role = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Acceso_Web", x => x.CveAccesoWeb);
                });

            migrationBuilder.CreateTable(
                name: "c_Colonia",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false),
                    c_Colonia = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    c_CodigoPostal = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Nombre = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_c_Colonia", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "c_CP",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false),
                    c_CP = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    c_Estado = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    c_Municipio = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    c_Localidad = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_c_CP", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "c_Estado",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false),
                    c_Estado = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    c_Pais = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Descripcion = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_c_Estado", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "c_Municipio",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false),
                    c_Municipio = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    c_Estado = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Descripcion = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_c_Municipio", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "c_Pais",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false),
                    c_Pais = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Descripcion = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_c_Pais", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "CatCausa",
                columns: table => new
                {
                    CveCausa = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Descripcion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CveClasificCausa = table.Column<int>(type: "int", nullable: true),
                    Taller = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatCausa", x => x.CveCausa);
                });

            migrationBuilder.CreateTable(
                name: "CatClasificacionOcupacion",
                columns: table => new
                {
                    CveClasificacion = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DescripcionClasificacion = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatClasificacionOcupacion", x => x.CveClasificacion);
                });

            migrationBuilder.CreateTable(
                name: "CatEmpresa",
                columns: table => new
                {
                    CveEmpresa = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Nombre = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    RFC = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Email = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Telefono = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CveEstados = table.Column<decimal>(type: "decimal(10,0)", nullable: true),
                    CveMunicipios = table.Column<decimal>(type: "decimal(10,0)", nullable: true),
                    CveLocalidad = table.Column<decimal>(type: "decimal(10,0)", nullable: true),
                    Direccion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    NumExterior = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CodigoPostal = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CveActividad = table.Column<int>(type: "int", nullable: true),
                    CveNoTrab = table.Column<short>(type: "smallint", nullable: true),
                    PSServicio = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PuestoPSS = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Entrevistador = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PuestoEntr = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    HorarioEntr = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DiaEntr = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FolioSIISNE = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Password = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatEmpresa", x => x.CveEmpresa);
                });

            migrationBuilder.CreateTable(
                name: "CatEscolaridad",
                columns: table => new
                {
                    CveEscolaridad = table.Column<short>(type: "smallint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Descripcion = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatEscolaridad", x => x.CveEscolaridad);
                });

            migrationBuilder.CreateTable(
                name: "CatEstatusCita",
                columns: table => new
                {
                    CveEstatusCita = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Descripcion = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatEstatusCita", x => x.CveEstatusCita);
                });

            migrationBuilder.CreateTable(
                name: "CatMunicipios",
                columns: table => new
                {
                    CveMunicipios = table.Column<float>(type: "real", nullable: false),
                    CveEstados = table.Column<float>(type: "real", nullable: true),
                    Nombre = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Area = table.Column<float>(type: "real", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatMunicipios", x => x.CveMunicipios);
                });

            migrationBuilder.CreateTable(
                name: "CatOcupacion",
                columns: table => new
                {
                    CveOcupacion = table.Column<decimal>(type: "decimal(10,2)", nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Salario = table.Column<decimal>(type: "decimal(10,0)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatOcupacion", x => x.CveOcupacion);
                });

            migrationBuilder.CreateTable(
                name: "CatOrigenCita",
                columns: table => new
                {
                    CveOrigenCita = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Descripcion = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatOrigenCita", x => x.CveOrigenCita);
                });

            migrationBuilder.CreateTable(
                name: "CatProgramas",
                columns: table => new
                {
                    CvePrograma = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Descripcion = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    Tipo = table.Column<int>(type: "int", nullable: true),
                    Presenta = table.Column<int>(type: "int", nullable: true),
                    Medido = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatProgramas", x => x.CvePrograma);
                });

            migrationBuilder.CreateTable(
                name: "CatTipoCita",
                columns: table => new
                {
                    CveTipoCita = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Descripcion = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatTipoCita", x => x.CveTipoCita);
                });

            migrationBuilder.CreateTable(
                name: "CatUnOperativa",
                columns: table => new
                {
                    CveUnOperativa = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Nombre = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatUnOperativa", x => x.CveUnOperativa);
                });

            migrationBuilder.CreateTable(
                name: "CausasEnvio",
                columns: table => new
                {
                    CveEnvio = table.Column<int>(type: "int", nullable: false),
                    CveCausa = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CausasEnvio", x => new { x.CveEnvio, x.CveCausa });
                });

            migrationBuilder.CreateTable(
                name: "DetalleClasificacionOcupacion",
                columns: table => new
                {
                    CveDetalleClasificacion = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CveClasificacion = table.Column<int>(type: "int", nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DetalleClasificacionOcupacion", x => x.CveDetalleClasificacion);
                });

            migrationBuilder.CreateTable(
                name: "Eventos",
                columns: table => new
                {
                    CveEvento = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Descripcion = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Eventos", x => x.CveEvento);
                });

            migrationBuilder.CreateTable(
                name: "KPI_Dashboard",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FechaCalculo = table.Column<DateTime>(type: "datetime2", nullable: true),
                    TotalBuscadores = table.Column<int>(type: "int", nullable: true),
                    TotalVacantes = table.Column<int>(type: "int", nullable: true),
                    TotalColocados = table.Column<int>(type: "int", nullable: true),
                    TasaColocacion = table.Column<decimal>(type: "decimal(5,2)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KPI_Dashboard", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "PostulacionEstatus",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Descripcion = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PostulacionEstatus", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "RefreshTokens",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    UserType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Token = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    FechaExpiracion = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Revocado = table.Column<bool>(type: "bit", nullable: false),
                    FechaCreacion = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RefreshTokens", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Roles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Nombre = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Roles", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Solicitante",
                columns: table => new
                {
                    CveSolicitante = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Folio = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Id_Sol = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Fecha_Alta = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Fecha_Alta_dt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Fecha_UltimaVisita = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CveOcupacion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Rfc = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Curp = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Nombre = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Paterno = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Materno = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Telefono = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Email = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CveEscolaridad = table.Column<decimal>(type: "decimal(10,0)", nullable: true),
                    Ingresomensual = table.Column<float>(type: "real", nullable: true),
                    CveEstado = table.Column<decimal>(type: "decimal(10,0)", nullable: true),
                    CveMunicipio = table.Column<decimal>(type: "decimal(10,0)", nullable: true),
                    CveLocalidad = table.Column<decimal>(type: "decimal(10,0)", nullable: true),
                    Habilidades = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Estatus = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Solicitante", x => x.CveSolicitante);
                });

            migrationBuilder.CreateTable(
                name: "Users",
                columns: table => new
                {
                    CveUser = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    user_name = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    password = table.Column<string>(type: "nvarchar(15)", maxLength: 15, nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    Activo = table.Column<int>(type: "int", nullable: true),
                    Email = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Rol = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    CveUnOperativa = table.Column<int>(type: "int", nullable: true),
                    IdRol = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.CveUser);
                });

            migrationBuilder.CreateTable(
                name: "Vacantes",
                columns: table => new
                {
                    CveVacante = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    NoVacante = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CveOcupacion = table.Column<decimal>(type: "decimal(10,2)", nullable: true),
                    PuestoOfrecido = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Fecha_dt = table.Column<DateTime>(type: "datetime2", nullable: true, computedColumnSql: "CONVERT(date, Fecha)", stored: true),
                    Salario = table.Column<decimal>(type: "decimal(10,2)", nullable: true),
                    CveEscolaridadMin = table.Column<int>(type: "int", nullable: true),
                    CveEscolaridadMax = table.Column<int>(type: "int", nullable: true),
                    NoPlazas = table.Column<int>(type: "int", nullable: true),
                    CveEstado = table.Column<int>(type: "int", nullable: true),
                    CveMunicipio = table.Column<int>(type: "int", nullable: true),
                    CveLocalidad = table.Column<int>(type: "int", nullable: true),
                    Habilidades = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Estatus = table.Column<int>(type: "int", nullable: true),
                    CveEmpresa = table.Column<int>(type: "int", nullable: true),
                    FolioSIISNE = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    TipoVacante = table.Column<int>(type: "int", nullable: true),
                    CveTurno = table.Column<int>(type: "int", nullable: true),
                    CveOrigenVac = table.Column<int>(type: "int", nullable: true),
                    CveExperiencia = table.Column<int>(type: "int", nullable: true),
                    CveSexo = table.Column<int>(type: "int", nullable: true),
                    CveEdoCivil = table.Column<int>(type: "int", nullable: true),
                    CveLicenciaManejo = table.Column<int>(type: "int", nullable: true),
                    CveCartilla = table.Column<int>(type: "int", nullable: true),
                    Edad1 = table.Column<int>(type: "int", nullable: true),
                    Edad2 = table.Column<int>(type: "int", nullable: true),
                    PrestacionesLey = table.Column<short>(type: "smallint", nullable: true),
                    Capacitacion = table.Column<short>(type: "smallint", nullable: true),
                    Planta = table.Column<short>(type: "smallint", nullable: true),
                    Promocion = table.Column<short>(type: "smallint", nullable: true),
                    OtrasPrest = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Actividades = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Observaciones = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PSServicio = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PuestoPSS = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Entrevistador = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PuestoEntr = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    HorarioEntr = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DiaEntr = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DirUbicacion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    TelUbicacion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CorreoEUbicacion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CveInfoSEE = table.Column<short>(type: "smallint", nullable: true),
                    Vigencia = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CPUbicacion = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Vacantes", x => x.CveVacante);
                    table.ForeignKey(
                        name: "FK_Vacantes_CatEmpresa_CveEmpresa",
                        column: x => x.CveEmpresa,
                        principalTable: "CatEmpresa",
                        principalColumn: "CveEmpresa",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "DiccionarioOcupacion",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CveOcupacion = table.Column<decimal>(type: "decimal(10,2)", nullable: false),
                    PuestosInclusivos = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DenominacionesNeutras = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DescripcionActividades = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DiccionarioOcupacion", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DiccionarioOcupacion_CatOcupacion_CveOcupacion",
                        column: x => x.CveOcupacion,
                        principalTable: "CatOcupacion",
                        principalColumn: "CveOcupacion",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UsuarioRoles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    UserType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    RoleId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UsuarioRoles", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UsuarioRoles_Roles_RoleId",
                        column: x => x.RoleId,
                        principalTable: "Roles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SolicitudHabilidades",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IdSolicitud = table.Column<int>(type: "int", nullable: false),
                    IdHabilidad = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SolicitudHabilidades", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SolicitudHabilidades_Solicitante_IdSolicitud",
                        column: x => x.IdSolicitud,
                        principalTable: "Solicitante",
                        principalColumn: "CveSolicitante",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SolicitudModalidad",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IdSolicitud = table.Column<int>(type: "int", nullable: false),
                    Modalidad = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SolicitudModalidad", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SolicitudModalidad_Solicitante_IdSolicitud",
                        column: x => x.IdSolicitud,
                        principalTable: "Solicitante",
                        principalColumn: "CveSolicitante",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AtencionSolicitante",
                columns: table => new
                {
                    CveAtencion = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CveSolicitante = table.Column<int>(type: "int", nullable: true),
                    CveUser = table.Column<int>(type: "int", nullable: true),
                    CveUserCanalizo = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: true),
                    FechaCanalizado = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Consejera = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    CveUserCambio = table.Column<int>(type: "int", nullable: true),
                    FechaCambio = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CveHorario = table.Column<int>(type: "int", nullable: true),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CveUnOperativa = table.Column<int>(type: "int", nullable: true),
                    CveEstatusCita = table.Column<int>(type: "int", nullable: true),
                    CveTipoCita = table.Column<int>(type: "int", nullable: true),
                    CveTipoSolicitante = table.Column<int>(type: "int", nullable: true),
                    CveProcedencia = table.Column<int>(type: "int", nullable: true),
                    Registrado = table.Column<short>(type: "smallint", nullable: true),
                    TiempoAtencion = table.Column<TimeSpan>(type: "time", nullable: true),
                    TiempoInicial = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    TiempoFinal = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    FechaRegistro = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CveEvento = table.Column<int>(type: "int", nullable: true),
                    ChkEvento = table.Column<int>(type: "int", nullable: true),
                    ChkTaller = table.Column<int>(type: "int", nullable: true),
                    FechaTaller = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CveUserEnvioTaller = table.Column<int>(type: "int", nullable: true),
                    CveSolicitud = table.Column<int>(type: "int", nullable: true),
                    Hora = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    CveOrigenAtencion = table.Column<int>(type: "int", nullable: true),
                    CveExpediente = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AtencionSolicitante", x => x.CveAtencion);
                    table.ForeignKey(
                        name: "FK_AtencionSolicitante_Solicitante_CveSolicitante",
                        column: x => x.CveSolicitante,
                        principalTable: "Solicitante",
                        principalColumn: "CveSolicitante",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_AtencionSolicitante_Users_CveUser",
                        column: x => x.CveUser,
                        principalTable: "Users",
                        principalColumn: "CveUser",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "CitaSolicitante",
                columns: table => new
                {
                    CveCita = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CveSolicitante = table.Column<int>(type: "int", nullable: true),
                    CveUnOperativa = table.Column<int>(type: "int", nullable: true),
                    CveHorario = table.Column<int>(type: "int", nullable: true),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CveEstatus = table.Column<int>(type: "int", nullable: true),
                    CveOrigen = table.Column<int>(type: "int", nullable: true),
                    CveUserConsejero = table.Column<int>(type: "int", nullable: true),
                    CveTipoCita = table.Column<int>(type: "int", nullable: true),
                    ChkEvento = table.Column<int>(type: "int", nullable: true),
                    CveEvento = table.Column<int>(type: "int", nullable: true),
                    Observaciones = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CitaSolicitante", x => x.CveCita);
                    table.ForeignKey(
                        name: "FK_CitaSolicitante_Solicitante_CveSolicitante",
                        column: x => x.CveSolicitante,
                        principalTable: "Solicitante",
                        principalColumn: "CveSolicitante",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_CitaSolicitante_Users_CveUserConsejero",
                        column: x => x.CveUserConsejero,
                        principalTable: "Users",
                        principalColumn: "CveUser",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "DiscapacidadVac",
                columns: table => new
                {
                    CveDiscapacidadVac = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CveDiscapacidad = table.Column<int>(type: "int", nullable: true),
                    CveVacante = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DiscapacidadVac", x => x.CveDiscapacidadVac);
                    table.ForeignKey(
                        name: "FK_DiscapacidadVac_Vacantes_CveVacante",
                        column: x => x.CveVacante,
                        principalTable: "Vacantes",
                        principalColumn: "CveVacante",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "EnvioSeguimiento",
                columns: table => new
                {
                    CveEnvio = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CveSolicitante = table.Column<int>(type: "int", nullable: true),
                    CveVacante = table.Column<int>(type: "int", nullable: true),
                    NoVacante = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FechaEnvio = table.Column<DateTime>(type: "datetime2", nullable: true),
                    FechaEnvio_dt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Colocado = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FechaCol = table.Column<DateTime>(type: "datetime2", nullable: true),
                    HoraCol = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Rechazado = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FechaRechazo = table.Column<DateTime>(type: "datetime2", nullable: true),
                    HoraRechazo = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Cancelado = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FechaCancelado = table.Column<DateTime>(type: "datetime2", nullable: true),
                    HoraCancelado = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Observacion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Status = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EnvioSeguimiento", x => x.CveEnvio);
                    table.ForeignKey(
                        name: "FK_EnvioSeguimiento_Solicitante_CveSolicitante",
                        column: x => x.CveSolicitante,
                        principalTable: "Solicitante",
                        principalColumn: "CveSolicitante",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_EnvioSeguimiento_Vacantes_CveVacante",
                        column: x => x.CveVacante,
                        principalTable: "Vacantes",
                        principalColumn: "CveVacante",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "MatchingScore",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IdSolicitud = table.Column<int>(type: "int", nullable: false),
                    IdVacante = table.Column<int>(type: "int", nullable: false),
                    ScorePuesto = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    ScoreEscolaridad = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    ScoreSalario = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    ScoreUbicacion = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    ScoreHabilidades = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    ScoreModalidad = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    ScoreTotal = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    FechaCalculo = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MatchingScore", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MatchingScore_Solicitante_IdSolicitud",
                        column: x => x.IdSolicitud,
                        principalTable: "Solicitante",
                        principalColumn: "CveSolicitante",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_MatchingScore_Vacantes_IdVacante",
                        column: x => x.IdVacante,
                        principalTable: "Vacantes",
                        principalColumn: "CveVacante",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "VacanteModalidad",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IdVacante = table.Column<int>(type: "int", nullable: false),
                    Modalidad = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VacanteModalidad", x => x.Id);
                    table.ForeignKey(
                        name: "FK_VacanteModalidad_Vacantes_IdVacante",
                        column: x => x.IdVacante,
                        principalTable: "Vacantes",
                        principalColumn: "CveVacante",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SolicitanteObservacion",
                columns: table => new
                {
                    CveObservacion = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CveAtencion = table.Column<int>(type: "int", nullable: false),
                    CveSolicitante = table.Column<int>(type: "int", nullable: true),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Hora = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    Observacion = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CveUser = table.Column<int>(type: "int", nullable: true),
                    CveUserUltimo = table.Column<int>(type: "int", nullable: true),
                    UltimoTexto = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Fechas = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CveEstatus = table.Column<int>(type: "int", nullable: true),
                    CveSolicitud = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SolicitanteObservacion", x => x.CveObservacion);
                    table.ForeignKey(
                        name: "FK_SolicitanteObservacion_AtencionSolicitante_CveAtencion",
                        column: x => x.CveAtencion,
                        principalTable: "AtencionSolicitante",
                        principalColumn: "CveAtencion",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SolicitanteObservacion_Solicitante_CveSolicitante",
                        column: x => x.CveSolicitante,
                        principalTable: "Solicitante",
                        principalColumn: "CveSolicitante",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "ColocacionDetalle",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IdEnvio = table.Column<int>(type: "int", nullable: false),
                    FechaColocacion = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IdPuesto = table.Column<int>(type: "int", nullable: true),
                    SalarioReal = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    Observaciones = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ColocacionDetalle", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ColocacionDetalle_EnvioSeguimiento_IdEnvio",
                        column: x => x.IdEnvio,
                        principalTable: "EnvioSeguimiento",
                        principalColumn: "CveEnvio",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SeguimientoPostColocacion",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IdColocacion = table.Column<int>(type: "int", nullable: false),
                    FechaSeguimiento = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EstatusLaboral = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Comentarios = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IdConsejero = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SeguimientoPostColocacion", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SeguimientoPostColocacion_ColocacionDetalle_IdColocacion",
                        column: x => x.IdColocacion,
                        principalTable: "ColocacionDetalle",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SeguimientoPostColocacion_Users_IdConsejero",
                        column: x => x.IdConsejero,
                        principalTable: "Users",
                        principalColumn: "CveUser",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AtencionSolicitante_CveSolicitante",
                table: "AtencionSolicitante",
                column: "CveSolicitante");

            migrationBuilder.CreateIndex(
                name: "IX_AtencionSolicitante_CveUser",
                table: "AtencionSolicitante",
                column: "CveUser");

            migrationBuilder.CreateIndex(
                name: "IX_CitaSolicitante_CveSolicitante",
                table: "CitaSolicitante",
                column: "CveSolicitante");

            migrationBuilder.CreateIndex(
                name: "IX_CitaSolicitante_CveUserConsejero",
                table: "CitaSolicitante",
                column: "CveUserConsejero");

            migrationBuilder.CreateIndex(
                name: "IX_ColocacionDetalle_IdEnvio",
                table: "ColocacionDetalle",
                column: "IdEnvio");

            migrationBuilder.CreateIndex(
                name: "IX_DiccionarioOcupacion_CveOcupacion",
                table: "DiccionarioOcupacion",
                column: "CveOcupacion");

            migrationBuilder.CreateIndex(
                name: "IX_DiscapacidadVac_CveVacante",
                table: "DiscapacidadVac",
                column: "CveVacante");

            migrationBuilder.CreateIndex(
                name: "IX_EnvioSeguimiento_CveSolicitante",
                table: "EnvioSeguimiento",
                column: "CveSolicitante");

            migrationBuilder.CreateIndex(
                name: "IX_EnvioSeguimiento_CveVacante",
                table: "EnvioSeguimiento",
                column: "CveVacante");

            migrationBuilder.CreateIndex(
                name: "IX_MatchingScore_IdSolicitud",
                table: "MatchingScore",
                column: "IdSolicitud");

            migrationBuilder.CreateIndex(
                name: "IX_MatchingScore_IdVacante",
                table: "MatchingScore",
                column: "IdVacante");

            migrationBuilder.CreateIndex(
                name: "IX_SeguimientoPostColocacion_IdColocacion",
                table: "SeguimientoPostColocacion",
                column: "IdColocacion");

            migrationBuilder.CreateIndex(
                name: "IX_SeguimientoPostColocacion_IdConsejero",
                table: "SeguimientoPostColocacion",
                column: "IdConsejero");

            migrationBuilder.CreateIndex(
                name: "IX_SolicitanteObservacion_CveAtencion",
                table: "SolicitanteObservacion",
                column: "CveAtencion");

            migrationBuilder.CreateIndex(
                name: "IX_SolicitanteObservacion_CveSolicitante",
                table: "SolicitanteObservacion",
                column: "CveSolicitante");

            migrationBuilder.CreateIndex(
                name: "IX_SolicitudHabilidades_IdSolicitud",
                table: "SolicitudHabilidades",
                column: "IdSolicitud");

            migrationBuilder.CreateIndex(
                name: "IX_SolicitudModalidad_IdSolicitud",
                table: "SolicitudModalidad",
                column: "IdSolicitud");

            migrationBuilder.CreateIndex(
                name: "IX_UsuarioRoles_RoleId",
                table: "UsuarioRoles",
                column: "RoleId");

            migrationBuilder.CreateIndex(
                name: "IX_VacanteModalidad_IdVacante",
                table: "VacanteModalidad",
                column: "IdVacante");

            migrationBuilder.CreateIndex(
                name: "IX_Vacantes_CveEmpresa",
                table: "Vacantes",
                column: "CveEmpresa");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Acceso_Web");

            migrationBuilder.DropTable(
                name: "c_Colonia");

            migrationBuilder.DropTable(
                name: "c_CP");

            migrationBuilder.DropTable(
                name: "c_Estado");

            migrationBuilder.DropTable(
                name: "c_Municipio");

            migrationBuilder.DropTable(
                name: "c_Pais");

            migrationBuilder.DropTable(
                name: "CatCausa");

            migrationBuilder.DropTable(
                name: "CatClasificacionOcupacion");

            migrationBuilder.DropTable(
                name: "CatEscolaridad");

            migrationBuilder.DropTable(
                name: "CatEstatusCita");

            migrationBuilder.DropTable(
                name: "CatMunicipios");

            migrationBuilder.DropTable(
                name: "CatOrigenCita");

            migrationBuilder.DropTable(
                name: "CatProgramas");

            migrationBuilder.DropTable(
                name: "CatTipoCita");

            migrationBuilder.DropTable(
                name: "CatUnOperativa");

            migrationBuilder.DropTable(
                name: "CausasEnvio");

            migrationBuilder.DropTable(
                name: "CitaSolicitante");

            migrationBuilder.DropTable(
                name: "DetalleClasificacionOcupacion");

            migrationBuilder.DropTable(
                name: "DiccionarioOcupacion");

            migrationBuilder.DropTable(
                name: "DiscapacidadVac");

            migrationBuilder.DropTable(
                name: "Eventos");

            migrationBuilder.DropTable(
                name: "KPI_Dashboard");

            migrationBuilder.DropTable(
                name: "MatchingScore");

            migrationBuilder.DropTable(
                name: "PostulacionEstatus");

            migrationBuilder.DropTable(
                name: "RefreshTokens");

            migrationBuilder.DropTable(
                name: "SeguimientoPostColocacion");

            migrationBuilder.DropTable(
                name: "SolicitanteObservacion");

            migrationBuilder.DropTable(
                name: "SolicitudHabilidades");

            migrationBuilder.DropTable(
                name: "SolicitudModalidad");

            migrationBuilder.DropTable(
                name: "UsuarioRoles");

            migrationBuilder.DropTable(
                name: "VacanteModalidad");

            migrationBuilder.DropTable(
                name: "CatOcupacion");

            migrationBuilder.DropTable(
                name: "ColocacionDetalle");

            migrationBuilder.DropTable(
                name: "AtencionSolicitante");

            migrationBuilder.DropTable(
                name: "Roles");

            migrationBuilder.DropTable(
                name: "EnvioSeguimiento");

            migrationBuilder.DropTable(
                name: "Users");

            migrationBuilder.DropTable(
                name: "Solicitante");

            migrationBuilder.DropTable(
                name: "Vacantes");

            migrationBuilder.DropTable(
                name: "CatEmpresa");
        }
    }
}
