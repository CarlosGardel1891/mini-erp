using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MiniErp.Core.Entities;
using MiniErp.Core.Services;
using MiniErp.Infrastructure.Identity;

namespace MiniErp.Infrastructure.Data;

public static class DbSeeder
{
    public static async Task InitializeAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var config = sp.GetRequiredService<IConfiguration>();
        var logger = sp.GetRequiredService<ILoggerFactory>().CreateLogger("DbSeeder");

        if (db.Database.IsSqlServer())
            await db.Database.MigrateAsync();
        else
            await db.Database.EnsureCreatedAsync();

        var roleManager = sp.GetRequiredService<RoleManager<IdentityRole>>();
        foreach (var role in Roles.All)
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));

        var userManager = sp.GetRequiredService<UserManager<AppUser>>();
        var adminEmail = config["Seed:AdminEmail"] ?? "admin@minierp.uy";
        var adminPassword = config["Seed:AdminPassword"];
        if (!string.IsNullOrWhiteSpace(adminPassword))
            await EnsureUserAsync(userManager, adminEmail, "Administrador", adminPassword, Roles.Admin, logger);

        if (config.GetValue<bool>("Seed:DemoData"))
        {
            var demoPassword = config["Seed:DemoPassword"] ?? "Demo1234!";
            await EnsureUserAsync(userManager, "admin@demo.uy", "Ana Admin", demoPassword, Roles.Admin, logger);
            await EnsureUserAsync(userManager, "vendedor@demo.uy", "Valentín Vendedor", demoPassword, Roles.Sales, logger);
            await EnsureUserAsync(userManager, "deposito@demo.uy", "Diego Depósito", demoPassword, Roles.Warehouse, logger);
            await SeedCatalogAsync(db);
        }
    }

    private static async Task EnsureUserAsync(UserManager<AppUser> users, string email, string fullName, string password, string role, ILogger logger)
    {
        var user = await users.FindByEmailAsync(email);
        if (user is null)
        {
            user = new AppUser { UserName = email, Email = email, FullName = fullName, EmailConfirmed = true };
            var result = await users.CreateAsync(user, password);
            if (!result.Succeeded)
            {
                logger.LogWarning("Could not seed user {Email}: {Errors}", email, string.Join("; ", result.Errors.Select(e => e.Description)));
                return;
            }
        }

        if (!await users.IsInRoleAsync(user, role))
            await users.AddToRoleAsync(user, role);
    }

    private static async Task SeedCatalogAsync(AppDbContext db)
    {
        if (await db.Products.AnyAsync())
            return;

        var products = new (string Sku, string Name, decimal Price, TaxRate Rate, int Stock, int Min)[]
        {
            ("YER-001", "Yerba mate 1 kg", 210m, TaxRate.Minimum, 120, 20),
            ("ARR-001", "Arroz 1 kg", 65m, TaxRate.Minimum, 200, 40),
            ("ACE-001", "Aceite de girasol 900 ml", 120m, TaxRate.Minimum, 80, 15),
            ("DUL-001", "Dulce de leche 1 kg", 180m, TaxRate.Minimum, 60, 10),
            ("DET-001", "Detergente 750 ml", 95m, TaxRate.Basic, 90, 20),
            ("PAP-001", "Papel higiénico x4", 140m, TaxRate.Basic, 8, 15),
            ("REF-001", "Refresco cola 2 L", 110m, TaxRate.Basic, 150, 30),
            ("TER-001", "Termo acero 1 L", 1450m, TaxRate.Basic, 12, 5),
            ("LIB-001", "Libro de texto escolar", 690m, TaxRate.Exempt, 25, 5),
        };

        foreach (var p in products)
        {
            var product = new Product { Sku = p.Sku, Name = p.Name, UnitPrice = p.Price, TaxRate = p.Rate, MinStock = p.Min };
            product.ApplyMovement(p.Stock, StockMovementType.Purchase, "Stock inicial", "seed");
            db.Products.Add(product);
        }

        db.Customers.AddRange(
            new Customer { Name = "Almacén La Esquina", DocumentType = DocumentType.RUT, DocumentNumber = "214567890011", Email = "compras@laesquina.uy", Address = "Bvar. Artigas 1500, Montevideo" },
            new Customer { Name = "Supermercado del Prado", DocumentType = DocumentType.RUT, DocumentNumber = "217654320018", Email = "admin@superprado.uy", Address = "Av. Agraciada 3200, Montevideo" },
            new Customer { Name = "María Rodríguez", DocumentType = DocumentType.CI, DocumentNumber = "45678901", Email = "maria.rodriguez@example.com", Address = "Canelones 900, Montevideo" });

        await db.SaveChangesAsync();
    }
}
