using Microsoft.EntityFrameworkCore;
using MiniErp.Core.Entities;
using MiniErp.Core.Exceptions;
using MiniErp.Infrastructure.Data;

namespace MiniErp.Infrastructure.Services;

public class InvoiceService(AppDbContext db, OrderService orders)
{
    public IQueryable<Invoice> Query() => db.Invoices
        .Include(i => i.Order).ThenInclude(o => o!.Customer)
        .Include(i => i.Order).ThenInclude(o => o!.Lines);

    public async Task<Invoice> GetAsync(int id) =>
        await Query().FirstOrDefaultAsync(i => i.Id == id)
        ?? throw new NotFoundException("Factura no encontrada.");

    public async Task<Invoice> CreateFromOrderAsync(int orderId, string? userName)
    {
        var order = await orders.GetAsync(orderId);
        order.MarkInvoiced();

        var totals = order.Totals;
        var nextSequence = (await db.Invoices.MaxAsync(i => (int?)i.Sequence) ?? 0) + 1;

        var invoice = new Invoice
        {
            Order = order,
            OrderId = order.Id,
            Sequence = nextSequence,
            Number = Invoice.FormatNumber(nextSequence),
            IssuedAt = DateTime.UtcNow,
            IssuedBy = userName,
            NetExempt = totals.NetExempt,
            NetMinimum = totals.NetMinimum,
            NetBasic = totals.NetBasic,
            TaxMinimum = totals.TaxMinimum,
            TaxBasic = totals.TaxBasic,
            Total = totals.Total
        };

        db.Invoices.Add(invoice);
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Unique index on Sequence/OrderId protects against double invoicing.
            throw new DomainException("No se pudo emitir la factura (posible numeración duplicada). Reintentá.");
        }

        return invoice;
    }
}
