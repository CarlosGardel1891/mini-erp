using MiniErp.Core.Exceptions;

namespace MiniErp.Core.Entities;

public class Product
{
    public int Id { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    /// <summary>Unit price before VAT, in Uruguayan pesos.</summary>
    public decimal UnitPrice { get; set; }
    public TaxRate TaxRate { get; set; } = TaxRate.Basic;
    public int Stock { get; private set; }
    public int MinStock { get; set; }
    public bool IsActive { get; set; } = true;

    public bool IsLowStock => Stock <= MinStock;

    /// <summary>Optimistic concurrency token, regenerated on every stock change.</summary>
    public Guid ConcurrencyStamp { get; private set; } = Guid.NewGuid();

    public List<StockMovement> Movements { get; } = new();

    /// <summary>
    /// Applies a stock change and records it as a movement.
    /// Positive quantities add stock, negative quantities remove it.
    /// </summary>
    public StockMovement ApplyMovement(int quantity, StockMovementType type, string? reason, string? userName)
    {
        if (quantity == 0)
            throw new DomainException("La cantidad no puede ser cero.");
        if (Stock + quantity < 0)
            throw new DomainException($"Stock insuficiente para {Name} (disponible: {Stock}).");

        Stock += quantity;
        ConcurrencyStamp = Guid.NewGuid();
        var movement = new StockMovement
        {
            Product = this,
            ProductId = Id,
            Quantity = quantity,
            Type = type,
            Reason = reason,
            UserName = userName,
            CreatedAt = DateTime.UtcNow
        };
        Movements.Add(movement);
        return movement;
    }
}
