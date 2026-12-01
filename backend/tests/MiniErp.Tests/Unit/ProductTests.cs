using MiniErp.Core.Entities;
using MiniErp.Core.Exceptions;

namespace MiniErp.Tests.Unit;

public class ProductTests
{
    [Fact]
    public void Movement_updates_stock_and_is_recorded()
    {
        var product = new Product { Name = "Yerba", MinStock = 5 };

        product.ApplyMovement(10, StockMovementType.Purchase, "Compra", "test");
        product.ApplyMovement(-3, StockMovementType.Adjustment, "Rotura", "test");

        product.Stock.Should().Be(7);
        product.Movements.Should().HaveCount(2);
        product.IsLowStock.Should().BeFalse();
    }

    [Fact]
    public void Cannot_go_below_zero()
    {
        var product = new Product { Name = "Yerba" };
        product.ApplyMovement(2, StockMovementType.Purchase, null, null);

        var act = () => product.ApplyMovement(-3, StockMovementType.Adjustment, null, null);

        act.Should().Throw<DomainException>().WithMessage("*Stock insuficiente*");
        product.Stock.Should().Be(2);
    }

    [Fact]
    public void Zero_quantity_is_rejected()
    {
        var act = () => new Product().ApplyMovement(0, StockMovementType.Adjustment, null, null);
        act.Should().Throw<DomainException>();
    }

    [Fact]
    public void Low_stock_when_at_or_below_minimum()
    {
        var product = new Product { MinStock = 5 };
        product.ApplyMovement(5, StockMovementType.Purchase, null, null);
        product.IsLowStock.Should().BeTrue();
    }
}
