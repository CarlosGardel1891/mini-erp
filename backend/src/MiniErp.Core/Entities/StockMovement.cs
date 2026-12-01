namespace MiniErp.Core.Entities;

public enum StockMovementType
{
    Purchase = 1,
    Adjustment = 2,
    Sale = 3,
    SaleCancellation = 4
}

public class StockMovement
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public int Quantity { get; set; }
    public StockMovementType Type { get; set; }
    public string? Reason { get; set; }
    public string? UserName { get; set; }
    public DateTime CreatedAt { get; set; }
}
