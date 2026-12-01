namespace MiniErp.Core.Entities;

/// <summary>
/// Uruguayan VAT (IVA) categories. The numeric value is the percentage applied.
/// </summary>
public enum TaxRate
{
    Exempt = 0,
    Minimum = 10,
    Basic = 22
}
