using MiniErp.Core.Entities;

namespace MiniErp.Core.Services;

public record TaxTotals(
    decimal NetExempt,
    decimal NetMinimum,
    decimal NetBasic,
    decimal TaxMinimum,
    decimal TaxBasic)
{
    public decimal Subtotal => NetExempt + NetMinimum + NetBasic;
    public decimal TaxTotal => TaxMinimum + TaxBasic;
    public decimal Total => Subtotal + TaxTotal;
}

/// <summary>
/// Computes Uruguayan IVA. Prices are stored before tax; IVA is computed per rate
/// over the sum of net amounts (as on a DGI e-invoice) and rounded to 2 decimals.
/// </summary>
public static class TaxCalculator
{
    public static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);

    public static decimal RateOf(TaxRate rate) => (int)rate / 100m;

    public static TaxTotals Calculate(IEnumerable<(int Quantity, decimal UnitPrice, TaxRate Rate)> lines)
    {
        decimal exempt = 0, minimum = 0, basic = 0;
        foreach (var (quantity, unitPrice, rate) in lines)
        {
            var net = Round(quantity * unitPrice);
            switch (rate)
            {
                case TaxRate.Exempt: exempt += net; break;
                case TaxRate.Minimum: minimum += net; break;
                case TaxRate.Basic: basic += net; break;
                default: throw new ArgumentOutOfRangeException(nameof(lines), rate, "Unknown tax rate");
            }
        }

        return new TaxTotals(
            exempt,
            minimum,
            basic,
            Round(minimum * RateOf(TaxRate.Minimum)),
            Round(basic * RateOf(TaxRate.Basic)));
    }
}
