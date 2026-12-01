using System.Net;
using System.Net.Http.Json;
using MiniErp.Api.Dtos;
using MiniErp.Core.Entities;

namespace MiniErp.Tests.Integration;

public class ApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Admin = "admin@demo.uy";
    private const string Sales = "vendedor@demo.uy";
    private const string Warehouse = "deposito@demo.uy";

    [Fact]
    public async Task Anonymous_requests_are_rejected()
    {
        var response = await factory.CreateClient().GetAsync("/api/products");
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Wrong_password_returns_401()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/auth/login", new LoginRequest(Sales, "nope"));
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Theory]
    [InlineData(Warehouse, "/api/customers", HttpStatusCode.Forbidden)]
    [InlineData(Warehouse, "/api/invoices", HttpStatusCode.Forbidden)]
    [InlineData(Sales, "/api/users", HttpStatusCode.Forbidden)]
    [InlineData(Warehouse, "/api/products", HttpStatusCode.OK)]
    [InlineData(Sales, "/api/customers", HttpStatusCode.OK)]
    [InlineData(Admin, "/api/users", HttpStatusCode.OK)]
    public async Task Roles_are_enforced(string user, string url, HttpStatusCode expected)
    {
        var client = await factory.ClientForAsync(user);
        (await client.GetAsync(url)).StatusCode.Should().Be(expected);
    }

    [Fact]
    public async Task Sales_cannot_adjust_stock_but_warehouse_can()
    {
        var movement = new CreateStockMovementRequest(5, StockMovementType.Purchase, "Compra proveedor");

        var sales = await factory.ClientForAsync(Sales);
        (await sales.PostAsJsonAsync("/api/products/2/movements", movement, Json.Options)).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var warehouse = await factory.ClientForAsync(Warehouse);
        (await warehouse.PostAsJsonAsync("/api/products/2/movements", movement, Json.Options)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Order_to_invoice_flow()
    {
        var client = await factory.ClientForAsync(Sales);
        var before = await client.GetFromJsonAsync<ProductDto>("/api/products/3", Json.Options);

        // 1. Create a draft order.
        var create = await client.PostAsJsonAsync("/api/orders",
            new CreateOrderRequest(1, [new CreateOrderLineRequest(3, 2), new CreateOrderLineRequest(5, 1)], "Entrega martes"), Json.Options);
        create.StatusCode.Should().Be(HttpStatusCode.Created);
        var order = (await create.Content.ReadFromJsonAsync<OrderDto>(Json.Options))!;
        order.Status.Should().Be(OrderStatus.Draft);

        // Aceite 120 x2 = 240 @10% -> 24 ; Detergente 95 @22% -> 20.90
        order.Totals.Total.Should().Be(240m + 24m + 95m + 20.90m);

        // 2. Confirm: stock goes down.
        var confirmed = await (await client.PostAsync($"/api/orders/{order.Id}/confirm", null)).Content.ReadFromJsonAsync<OrderDto>(Json.Options);
        confirmed!.Status.Should().Be(OrderStatus.Confirmed);
        var after = await client.GetFromJsonAsync<ProductDto>("/api/products/3", Json.Options);
        after!.Stock.Should().Be(before!.Stock - 2);

        // 3. Invoice it.
        var invoiceResponse = await client.PostAsJsonAsync("/api/invoices", new CreateInvoiceRequest(order.Id), Json.Options);
        invoiceResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var invoice = (await invoiceResponse.Content.ReadFromJsonAsync<InvoiceDto>(Json.Options))!;
        invoice.Number.Should().MatchRegex(@"^A-\d{6}$");
        invoice.Totals.Total.Should().Be(order.Totals.Total);

        // 4. Cannot invoice twice.
        (await client.PostAsJsonAsync("/api/invoices", new CreateInvoiceRequest(order.Id), Json.Options))
            .StatusCode.Should().Be(HttpStatusCode.BadRequest);

        // 5. PDF downloads.
        var pdf = await client.GetAsync($"/api/invoices/{invoice.Id}/pdf");
        pdf.Content.Headers.ContentType!.MediaType.Should().Be("application/pdf");
        var bytes = await pdf.Content.ReadAsByteArrayAsync();
        System.Text.Encoding.ASCII.GetString(bytes, 0, 4).Should().Be("%PDF");
    }

    [Fact]
    public async Task Confirming_without_stock_returns_problem_details()
    {
        var client = await factory.ClientForAsync(Sales);
        var create = await client.PostAsJsonAsync("/api/orders",
            new CreateOrderRequest(2, [new CreateOrderLineRequest(8, 9999)], null), Json.Options);
        var order = (await create.Content.ReadFromJsonAsync<OrderDto>(Json.Options))!;

        var response = await client.PostAsync($"/api/orders/{order.Id}/confirm", null);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.Content.ReadAsStringAsync()).Should().Contain("Stock insuficiente");
    }

    [Fact]
    public async Task Duplicate_sku_is_rejected()
    {
        var admin = await factory.ClientForAsync(Admin);
        var request = new CreateProductRequest("YER-001", "Otra yerba", null, 100m, TaxRate.Minimum, 0, 0);
        (await admin.PostAsJsonAsync("/api/products", request, Json.Options)).StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }
}
