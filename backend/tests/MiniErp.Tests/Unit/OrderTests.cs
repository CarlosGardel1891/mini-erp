using MiniErp.Core.Entities;
using MiniErp.Core.Exceptions;

namespace MiniErp.Tests.Unit;

public class OrderTests
{
    private static Product NewProduct(int id, int stock, decimal price = 100m, TaxRate rate = TaxRate.Basic)
    {
        var p = new Product { Id = id, Name = $"P{id}", UnitPrice = price, TaxRate = rate };
        if (stock > 0) p.ApplyMovement(stock, StockMovementType.Purchase, null, null);
        return p;
    }

    [Fact]
    public void Adding_same_product_twice_merges_lines()
    {
        var order = new Order();
        var product = NewProduct(1, 10);

        order.AddLine(product, 2);
        order.AddLine(product, 3);

        order.Lines.Should().ContainSingle().Which.Quantity.Should().Be(5);
    }

    [Fact]
    public void Line_keeps_price_snapshot()
    {
        var order = new Order();
        var product = NewProduct(1, 10, price: 100m);
        order.AddLine(product, 1);

        product.UnitPrice = 999m;

        order.Lines[0].UnitPrice.Should().Be(100m);
    }

    [Fact]
    public void Confirm_decrements_stock()
    {
        var order = new Order();
        var a = NewProduct(1, 10);
        var b = NewProduct(2, 4);
        order.AddLine(a, 3);
        order.AddLine(b, 4);

        order.Confirm("vendedor");

        order.Status.Should().Be(OrderStatus.Confirmed);
        a.Stock.Should().Be(7);
        b.Stock.Should().Be(0);
    }

    [Fact]
    public void Confirm_with_insufficient_stock_changes_nothing()
    {
        var order = new Order();
        var a = NewProduct(1, 10);
        var b = NewProduct(2, 1);
        order.AddLine(a, 3);
        order.AddLine(b, 2);

        var act = () => order.Confirm("vendedor");

        act.Should().Throw<DomainException>();
        order.Status.Should().Be(OrderStatus.Draft);
        a.Stock.Should().Be(10, "validation happens before any stock is touched");
    }

    [Fact]
    public void Cancel_confirmed_order_returns_stock()
    {
        var order = new Order();
        var a = NewProduct(1, 10);
        order.AddLine(a, 4);
        order.Confirm(null);

        order.Cancel(null);

        order.Status.Should().Be(OrderStatus.Cancelled);
        a.Stock.Should().Be(10);
    }

    [Fact]
    public void Invoiced_order_cannot_be_cancelled_or_modified()
    {
        var order = new Order();
        var a = NewProduct(1, 10);
        order.AddLine(a, 1);
        order.Confirm(null);
        order.MarkInvoiced();

        order.Invoking(o => o.Cancel(null)).Should().Throw<DomainException>();
        order.Invoking(o => o.AddLine(a, 1)).Should().Throw<DomainException>();
        order.Invoking(o => o.MarkInvoiced()).Should().Throw<DomainException>();
    }

    [Fact]
    public void Draft_order_cannot_be_invoiced()
    {
        var order = new Order();
        order.AddLine(NewProduct(1, 10), 1);
        order.Invoking(o => o.MarkInvoiced()).Should().Throw<DomainException>();
    }

    [Fact]
    public void Inactive_product_cannot_be_ordered()
    {
        var product = NewProduct(1, 10);
        product.IsActive = false;
        new Order().Invoking(o => o.AddLine(product, 1)).Should().Throw<DomainException>();
    }
}
