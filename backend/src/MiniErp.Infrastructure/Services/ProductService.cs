using Microsoft.EntityFrameworkCore;
using MiniErp.Core.Entities;
using MiniErp.Core.Exceptions;
using MiniErp.Infrastructure.Data;

namespace MiniErp.Infrastructure.Services;

public class ProductService(AppDbContext db)
{
    public async Task<Product> CreateAsync(Product product, int initialStock, string? userName)
    {
        if (await db.Products.AnyAsync(p => p.Sku == product.Sku))
            throw new DomainException($"Ya existe un producto con SKU {product.Sku}.");

        if (initialStock > 0)
            product.ApplyMovement(initialStock, StockMovementType.Purchase, "Stock inicial", userName);

        db.Products.Add(product);
        await db.SaveChangesAsync();
        return product;
    }

    public async Task<StockMovement> RegisterMovementAsync(int productId, int quantity, StockMovementType type, string? reason, string? userName)
    {
        if (type is StockMovementType.Sale or StockMovementType.SaleCancellation)
            throw new DomainException("Los movimientos de venta se generan desde los pedidos.");

        var product = await db.Products.FindAsync(productId)
                      ?? throw new NotFoundException("Producto no encontrado.");

        var movement = product.ApplyMovement(quantity, type, reason, userName);
        await db.SaveChangesAsync();
        return movement;
    }
}
