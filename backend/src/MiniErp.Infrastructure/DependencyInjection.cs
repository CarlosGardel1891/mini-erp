using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MiniErp.Core.Services;
using MiniErp.Infrastructure.Data;
using MiniErp.Infrastructure.Identity;
using MiniErp.Infrastructure.Pdf;
using MiniErp.Infrastructure.Services;

namespace MiniErp.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Registers EF Core, Identity and application services.
    /// Database:Provider = "SqlServer" (default, Azure SQL) or "Sqlite" (zero-setup local dev).
    /// </summary>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        var provider = config["Database:Provider"] ?? "SqlServer";
        var connectionString = config.GetConnectionString("Default")
                               ?? throw new InvalidOperationException("ConnectionStrings:Default is not configured.");

        services.AddDbContext<AppDbContext>(options =>
        {
            if (provider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
                options.UseSqlite(connectionString);
            else
                options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure());
        });

        services.AddIdentityCore<AppUser>(o =>
            {
                o.Password.RequiredLength = 8;
                o.Password.RequireNonAlphanumeric = false;
                o.User.RequireUniqueEmail = true;
                o.Lockout.MaxFailedAccessAttempts = 5;
            })
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<AppDbContext>();

        services.Configure<CompanyInfo>(config.GetSection("Company"));
        services.AddSingleton<IInvoicePdfGenerator, InvoicePdfGenerator>();
        services.AddScoped<ProductService>();
        services.AddScoped<OrderService>();
        services.AddScoped<InvoiceService>();
        return services;
    }
}
