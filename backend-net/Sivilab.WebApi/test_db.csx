using System;
using System.Linq;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using Sivilab.Infrastructure.Data;

var builder = new ConfigurationBuilder().AddJsonFile("appsettings.json");
var config = builder.Build();

var services = new ServiceCollection();
services.AddDbContext<SivilabDbContext>(options => options.UseSqlServer(config.GetConnectionString("DefaultConnection")));
var provider = services.BuildServiceProvider();
var context = provider.GetRequiredService<SivilabDbContext>();

var users = context.Users.Where(u => u.CveUnOperativa == 1 && u.Activo == 1).ToList();
Console.WriteLine($"Found {users.Count} users with Activo=1 in CveUnOperativa=1");
foreach (var u in users) {
    Console.WriteLine($"- {u.UserName} (Rol: {u.Rol}, IdRol: {u.IdRol})");
}
