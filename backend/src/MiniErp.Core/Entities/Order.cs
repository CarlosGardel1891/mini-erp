using MiniErp.Core.Exceptions;
using MiniErp.Core.Services;

namespace MiniErp.Core.Entities;

public enum OrderStatus
{
    Draft = 1,
    Confirmed = 2,
    Invoiced = 3,
    Cancelled = 4
}

public class Order
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer? Customer { get; set; }
    public OrderStatus Status { get; private set; } = OrderStatus.Draft;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? CreatedBy { get; set; }
    public string? Notes { get; set; }
    public List<OrderLine> Lines { get; } = new();
    public Invoice? Invoice { get; set; }

    public TaxTotals Totals => TaxCalculator.Calculate(Lines.Select(l => (l.Quantity, l.UnitPrice, l.TaxRate)));

    public void AddLine(Product product, int quantity)
    {
        EnsureStatus(OrderStatus.Draft, "Solo se pueden modificar pedidos en borrador.");
        if (quantity <= 0)
            throw new DomainException("La cantidad debe ser mayor a cero.");
        if (!product.IsActive)
            throw new DomainException($"El producto {product.Name} está inactivo.");

        var existing = Lines.FirstOrDefault(l => l.ProductId == product.Id && product.Id != 0)
                       ?? Lines.FirstOrDefault(l => ReferenceEquals(l.Product, product));
        if (existing is not null)
        {
            existing.Quantity += quantity;
            return;
        }

        Lines.Add(new OrderLine
        {
            Product = product,
            ProductId = product.Id,
            ProductName = product.Name,
            Quantity = quantity,
            UnitPrice = product.UnitPrice,
            TaxRate = product.TaxRate
        });
    }

    /// <summary>Confirms the order and reserves stock for every line.</summary>
    public void Confirm(string? userName)
    {
        EnsureStatus(OrderStatus.Draft, "Solo se pueden confirmar pedidos en borrador.");
        if (Lines.Count == 0)
            throw new DomainException("El pedido no tiene líneas.");

        // Validate everything first so a failure does not leave stock half-updated.
        foreach (var line in Lines)
        {
            var product = line.Product ?? throw new InvalidOperationException("Order line product not loaded.");
            if (product.Stock < line.Quantity)
                throw new DomainException($"Stock insuficiente para {product.Name} (disponible: {product.Stock}, pedido: {line.Quantity}).");
        }

        foreach (var line in Lines)
            line.Product!.ApplyMovement(-line.Quantity, StockMovementType.Sale, $"Pedido #{Id}", userName);

        Status = OrderStatus.Confirmed;
    }

    /// <summary>Cancels the order. Stock is returned if it had been confirmed.</summary>
    public void Cancel(string? userName)
    {
        if (Status is OrderStatus.Invoiced)
            throw new DomainException("No se puede cancelar un pedido facturado.");
        if (Status is OrderStatus.Cancelled)
            throw new DomainException("El pedido ya está cancelado.");

        if (Status is OrderStatus.Confirmed)
        {
            foreach (var line in Lines)
            {
                var product = line.Product ?? throw new InvalidOperationException("Order line product not loaded.");
                product.ApplyMovement(line.Quantity, StockMovementType.SaleCancellation, $"Cancelación pedido #{Id}", userName);
            }
        }

        Status = OrderStatus.Cancelled;
    }

    public void MarkInvoiced()
    {
        EnsureStatus(OrderStatus.Confirmed, "Solo se pueden facturar pedidos confirmados.");
        Status = OrderStatus.Invoiced;
    }

    private void EnsureStatus(OrderStatus expected, string message)
    {
        if (Status != expected)
            throw new DomainException(message);
    }
}

public class OrderLine
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }

    /// <summary>Snapshot of the product name at the time of the order.</summary>
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }

    /// <summary>Snapshot of the unit price (before VAT) at the time of the order.</summary>
    public decimal UnitPrice { get; set; }
    public TaxRate TaxRate { get; set; }

    public decimal NetAmount => TaxCalculator.Round(Quantity * UnitPrice);
}
