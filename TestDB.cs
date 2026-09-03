using System;
using System.Linq;
using Microsoft.EntityFrameworkCore;
using Sivilab.Infrastructure.Data;

var optionsBuilder = new DbContextOptionsBuilder<SivilabDbContext>();
optionsBuilder.UseSqlServer("Server=localhost;Database=SivilabDB;Trusted_Connection=True;MultipleActiveResultSets=true;Encrypt=False"); // Guessing connection string
using (var db = new SivilabDbContext(optionsBuilder.Options))
{
    var count = db.EnvioSeguimientos.Count();
    Console.WriteLine($"Total EnvioSeguimiento: {count}");
}
