using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using MiniErp.Core.Entities;
using MiniErp.Infrastructure.Identity;

namespace MiniErp.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<AppUser>(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderLine> OrderLines => Set<OrderLine>();
    public DbSet<Invoice> Invoices => Set<Invoice>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Product>(e =>
        {
            e.HasIndex(p => p.Sku).IsUnique();
            e.Property(p => p.Sku).HasMaxLength(32).IsRequired();
            e.Property(p => p.Name).HasMaxLength(200).IsRequired();
            e.Property(p => p.Description).HasMaxLength(1000);
            e.Property(p => p.UnitPrice).HasPrecision(18, 2);
            e.Property(p => p.Stock);
            e.Property(p => p.ConcurrencyStamp).IsConcurrencyToken();
            e.Ignore(p => p.IsLowStock);
            e.HasMany(p => p.Movements).WithOne(m => m.Product).HasForeignKey(m => m.ProductId);
        });

        builder.Entity<StockMovement>(e =>
        {
            e.Property(m => m.Reason).HasMaxLength(500);
            e.Property(m => m.UserName).HasMaxLength(256);
            e.HasIndex(m => m.CreatedAt);
        });

        builder.Entity<Customer>(e =>
        {
            e.Property(c => c.Name).HasMaxLength(200).IsRequired();
            e.Property(c => c.DocumentNumber).HasMaxLength(20).IsRequired();
            e.HasIndex(c => new { c.DocumentType, c.DocumentNumber }).IsUnique();
            e.Property(c => c.Email).HasMaxLength(256);
            e.Property(c => c.Phone).HasMaxLength(50);
            e.Property(c => c.Address).HasMaxLength(500);
        });

        builder.Entity<Order>(e =>
        {
            e.Property(o => o.Status);
            e.Property(o => o.Notes).HasMaxLength(1000);
            e.Property(o => o.CreatedBy).HasMaxLength(256);
            e.Ignore(o => o.Totals);
            e.HasOne(o => o.Customer).WithMany().HasForeignKey(o => o.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(o => o.Lines).WithOne().HasForeignKey(l => l.OrderId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(o => o.Invoice).WithOne(i => i.Order).HasForeignKey<Invoice>(i => i.OrderId);
            e.HasIndex(o => o.CreatedAt);
        });

        builder.Entity<OrderLine>(e =>
        {
            e.Property(l => l.ProductName).HasMaxLength(200);
            e.Property(l => l.UnitPrice).HasPrecision(18, 2);
            e.Ignore(l => l.NetAmount);
            e.HasOne(l => l.Product).WithMany().HasForeignKey(l => l.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Invoice>(e =>
        {
            e.HasIndex(i => i.Sequence).IsUnique();
            e.HasIndex(i => i.Number).IsUnique();
            e.Property(i => i.Number).HasMaxLength(20);
            e.Property(i => i.IssuedBy).HasMaxLength(256);
            foreach (var prop in new[] { "NetExempt", "NetMinimum", "NetBasic", "TaxMinimum", "TaxBasic", "Total" })
                e.Property(prop).HasPrecision(18, 2);
            e.Ignore(i => i.Subtotal);
            e.Ignore(i => i.TaxTotal);
        });
    }
}
