using Microsoft.EntityFrameworkCore;
using MiniErp.Core.Entities;
using MiniErp.Core.Exceptions;
using MiniErp.Infrastructure.Data;

namespace MiniErp.Infrastructure.Services;

public class OrderService(AppDbContext db)
{
    public IQueryable<Order> Query() => db.Orders
        .Include(o => o.Customer)
        .Include(o => o.Lines)
        .Include(o => o.Invoice);

    public async Task<Order> GetAsync(int id) =>
        await Query().Include(o => o.Lines).ThenInclude(l => l.Product).FirstOrDefaultAsync(o => o.Id == id)
        ?? throw new NotFoundException("Pedido no encontrado.");

    public async Task<Order> CreateAsync(int customerId, IEnumerable<(int ProductId, int Quantity)> lines, string? notes, string? userName)
    {
        if (!await db.Customers.AnyAsync(c => c.Id == customerId))
            throw new DomainException("Cliente no encontrado.");

        var order = new Order { CustomerId = customerId, Notes = notes, CreatedBy = userName, CreatedAt = DateTime.UtcNow };
        var lineList = lines.ToList();
        var productIds = lineList.Select(l => l.ProductId).Distinct().ToList();
        var products = await db.Products.Where(p => productIds.Contains(p.Id)).ToDictionaryAsync(p => p.Id);

        foreach (var (productId, quantity) in lineList)
        {
            if (!products.TryGetValue(productId, out var product))
                throw new DomainException($"Producto {productId} no encontrado.");
            order.AddLine(product, quantity);
        }

        if (order.Lines.Count == 0)
            throw new DomainException("El pedido debe tener al menos una línea.");

        db.Orders.Add(order);
        await db.SaveChangesAsync();
        return order;
    }

    public async Task<Order> ConfirmAsync(int id, string? userName)
    {
        var order = await GetAsync(id);
        order.Confirm(userName);
        await SaveWithConcurrencyCheckAsync();
        return order;
    }

    public async Task<Order> CancelAsync(int id, string? userName)
    {
        var order = await GetAsync(id);
        order.Cancel(userName);
        await SaveWithConcurrencyCheckAsync();
        return order;
    }

    private async Task SaveWithConcurrencyCheckAsync()
    {
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new DomainException("Otro usuario modificó los datos al mismo tiempo. Reintentá la operación.");
        }
    }
}
