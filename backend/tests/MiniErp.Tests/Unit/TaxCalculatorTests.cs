using MiniErp.Core.Entities;
using MiniErp.Core.Services;

namespace MiniErp.Tests.Unit;

public class TaxCalculatorTests
{
    [Fact]
    public void Applies_basic_and_minimum_rates_separately()
    {
        var totals = TaxCalculator.Calculate([
            (2, 100m, TaxRate.Basic),    // 200 net -> 44 IVA
            (3, 50m, TaxRate.Minimum),   // 150 net -> 15 IVA
            (1, 80m, TaxRate.Exempt)     // 80 net -> 0 IVA
        ]);

        totals.NetBasic.Should().Be(200m);
        totals.NetMinimum.Should().Be(150m);
        totals.NetExempt.Should().Be(80m);
        totals.TaxBasic.Should().Be(44m);
        totals.TaxMinimum.Should().Be(15m);
        totals.Subtotal.Should().Be(430m);
        totals.TaxTotal.Should().Be(59m);
        totals.Total.Should().Be(489m);
    }

    [Theory]
    [InlineData(1, 10.05, TaxRate.Basic, 2.21)]   // 2.211 -> 2.21
    [InlineData(1, 0.25, TaxRate.Basic, 0.06)]    // 0.055 -> 0.06 (away from zero)
    [InlineData(3, 33.33, TaxRate.Minimum, 10.00)] // 99.99 * 0.10 = 9.999 -> 10.00
    public void Rounds_tax_to_two_decimals(int qty, decimal price, TaxRate rate, decimal expectedTax)
    {
        var totals = TaxCalculator.Calculate([(qty, price, rate)]);
        (totals.TaxBasic + totals.TaxMinimum).Should().Be(expectedTax);
    }

    [Fact]
    public void Empty_order_has_zero_totals()
    {
        TaxCalculator.Calculate([]).Total.Should().Be(0m);
    }
}
