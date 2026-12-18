using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Sivilab.Core.Interfaces;
using Sivilab.Infrastructure.Data;
using Sivilab.Infrastructure.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers(options =>
    {
        options.Filters.Add<Sivilab.WebApi.Filters.AuditActionFilter>();
        options.Filters.Add<Sivilab.WebApi.Filters.TimeRestrictionFilter>();
        options.Filters.Add<Sivilab.WebApi.Filters.SingleSessionFilter>();
    })
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    });

builder.Services.AddSingleton<Sivilab.Core.Services.ConfiguracionUIService>();
builder.Services.AddSingleton<Sivilab.Core.Services.SmtpConfigService>();
builder.Services.AddSingleton<Sivilab.Core.Services.IEmailService, Sivilab.Core.Services.EmailService>();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Configure EF Core with SQL Server
builder.Services.AddDbContext<SivilabDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Configure Dependency Injection
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddHttpClient<Sivilab.Core.Interfaces.IBuetIntegrationService, Sivilab.Infrastructure.Services.BuetIntegrationService>()
    .ConfigurePrimaryHttpMessageHandler(() =>
    {
        var handler = new HttpClientHandler();
        if (builder.Environment.IsDevelopment() || builder.Configuration.GetValue<bool>("BuetIntegration:AllowUntrustedCert"))
        {
            handler.ServerCertificateCustomValidationCallback = HttpClientHandler.DangerousAcceptAnyServerCertificateValidator;
        }
        return handler;
    });
builder.Services.AddScoped<Sivilab.Core.Services.IBueIntegrationService>(sp => sp.GetRequiredService<Sivilab.Core.Interfaces.IBuetIntegrationService>());
builder.Services.AddHostedService<Sivilab.WebApi.Services.BuetAutoSyncBackgroundService>();

// Módulo de Atención Ciudadana
builder.Services.AddScoped<Sivilab.Core.Interfaces.IAtencionCiudadanaRepository, Sivilab.Infrastructure.Data.Repositories.AtencionCiudadanaRepository>();
builder.Services.AddScoped<Sivilab.Core.Interfaces.IAtencionCiudadanaService, Sivilab.Infrastructure.Services.AtencionCiudadanaService>();

// Módulo de Funcionarios (Admin)
builder.Services.AddScoped<Sivilab.Core.Interfaces.IFuncionarioRepository, Sivilab.Infrastructure.Data.Repositories.FuncionarioRepository>();
builder.Services.AddScoped<Sivilab.Core.Interfaces.IFuncionarioService, Sivilab.Infrastructure.Services.FuncionarioService>();

// Configure JWT Authentication
var secretKey = builder.Configuration["Jwt:Secret"] ?? "SivilabSuperSecretSecurityKey2026!!!";
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "Sivilab",
        ValidAudience = builder.Configuration["Jwt:Audience"] ?? "SivilabPortal",
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey))
    };
});

// Configure Rate Limiting para endpoints de autenticación
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 15,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

// Configure CORS
var configuredOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
var allowedOrigins = (configuredOrigins != null && configuredOrigins.Length > 0)
    ? configuredOrigins
    : new[]
    {
        "https://empleos.chiapas.gob.mx",
        "http://empleos.chiapas.gob.mx",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://localhost:3000"
    };

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline.
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        context.Response.StatusCode = 500;
        context.Response.ContentType = "application/json";
        if (app.Environment.IsDevelopment())
        {
            var exceptionFeature = context.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerPathFeature>();
            var ex = exceptionFeature?.Error;
            await context.Response.WriteAsJsonAsync(new
            {
                error = ex?.Message ?? "Internal Server Error",
                details = ex?.InnerException?.Message ?? ex?.Message
            });
        }
        else
        {
            await context.Response.WriteAsJsonAsync(new
            {
                error = "Ocurrió un error interno en el servidor."
            });
        }
    });
});

// Cabeceras HTTP de seguridad
app.Use(async (context, next) =>
{
    context.Response.Headers.TryAdd("X-Content-Type-Options", "nosniff");
    context.Response.Headers.TryAdd("X-Frame-Options", "SAMEORIGIN");
    context.Response.Headers.TryAdd("Referrer-Policy", "strict-origin-when-cross-origin");
    context.Response.Headers.TryAdd("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
    await next();
});

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHsts();
}

// Asegurar WebRootPath explícito para Linux
var webRoot = Path.Combine(builder.Environment.ContentRootPath, "wwwroot");
if (!Directory.Exists(webRoot))
{
    Directory.CreateDirectory(webRoot);
}
builder.Environment.WebRootPath = webRoot;

app.UseCors("AllowReactApp");

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(webRoot),
    OnPrepareResponse = ctx =>
    {
        ctx.Context.Response.Headers.TryAdd("X-Content-Type-Options", "nosniff");
    }
});

var uploadsDir = Path.Combine(webRoot, "uploads");
if (Directory.Exists(uploadsDir))
{
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(uploadsDir),
        RequestPath = "/uploads",
        OnPrepareResponse = ctx =>
        {
            ctx.Context.Response.Headers.TryAdd("X-Content-Type-Options", "nosniff");
        }
    });
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Ensure SolicitantesExperiencias table exists in database
using (var scope = app.Services.CreateScope())
{
    try
    {
        var dbContext = scope.ServiceProvider.GetRequiredService<SivilabDbContext>();
        var createTableSql = @"
        IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SolicitantesExperiencias')
        BEGIN
            CREATE TABLE [SolicitantesExperiencias] (
                [Id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                [CveSolicitante] INT NOT NULL,
                [CveSolicitud] INT NULL,
                [PuestoAnterior] NVARCHAR(250) NOT NULL,
                [Empresa] NVARCHAR(250) NULL,
                [CveExperiencia] INT NOT NULL DEFAULT 1,
                [ConocimientosYFunciones] NVARCHAR(MAX) NULL,
                [Periodo] NVARCHAR(100) NULL,
                [EsActivoEnSolicitud] BIT NOT NULL DEFAULT 0,
                [FechaRegistro] DATETIME NOT NULL DEFAULT GETDATE()
            );
        END
        
        IF NOT EXISTS (
            SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'Eventos' AND COLUMN_NAME = 'ImagenUrl'
        )
        BEGIN
            ALTER TABLE [Eventos] ADD [ImagenUrl] NVARCHAR(500) NULL;
        END";
        dbContext.Database.ExecuteSqlRaw(createTableSql);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Error verifying SolicitantesExperiencias table: {ex.Message}");
    }
}

app.Run();

