namespace MiniErp.Core.Entities;

public class Invoice
{
    public int Id { get; set; }

    /// <summary>Sequential invoice number, e.g. "A-000123".</summary>
    public string Number { get; set; } = string.Empty;
    public int Sequence { get; set; }
    public int OrderId { get; set; }
    public Order? Order { get; set; }
    public DateTime IssuedAt { get; set; } = DateTime.UtcNow;
    public string? IssuedBy { get; set; }

    // Totals are persisted so the invoice stays immutable even if tax rules change.
    public decimal NetExempt { get; set; }
    public decimal NetMinimum { get; set; }
    public decimal NetBasic { get; set; }
    public decimal TaxMinimum { get; set; }
    public decimal TaxBasic { get; set; }
    public decimal Total { get; set; }

    public decimal Subtotal => NetExempt + NetMinimum + NetBasic;
    public decimal TaxTotal => TaxMinimum + TaxBasic;

    public static string FormatNumber(int sequence) => $"A-{sequence:D6}";
}
