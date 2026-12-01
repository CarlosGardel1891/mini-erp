using System.ComponentModel.DataAnnotations;
using MiniErp.Core.Entities;

namespace MiniErp.Api.Dtos;

// ---------- Auth & users ----------
public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);
public record UserDto(string Id, string Email, string FullName, IReadOnlyList<string> Roles);
public record LoginResponse(string Token, DateTime ExpiresAt, UserDto User);
public record CreateUserRequest(
    [Required, EmailAddress] string Email,
    [Required, MaxLength(200)] string FullName,
    [Required, MinLength(8)] string Password,
    [Required] string Role);
public record UpdateUserRoleRequest([Required] string Role);

// ---------- Products ----------
public record ProductDto(
    int Id, string Sku, string Name, string? Description, decimal UnitPrice, TaxRate TaxRate,
    decimal PriceWithTax, int Stock, int MinStock, bool IsLowStock, bool IsActive)
{
    public static ProductDto From(Product p) => new(
        p.Id, p.Sku, p.Name, p.Description, p.UnitPrice, p.TaxRate,
        Math.Round(p.UnitPrice * (1 + (int)p.TaxRate / 100m), 2), p.Stock, p.MinStock, p.IsLowStock, p.IsActive);
}

public record CreateProductRequest(
    [Required, MaxLength(32)] string Sku,
    [Required, MaxLength(200)] string Name,
    [MaxLength(1000)] string? Description,
    [Range(0, 100_000_000)] decimal UnitPrice,
    TaxRate TaxRate,
    [Range(0, int.MaxValue)] int MinStock,
    [Range(0, int.MaxValue)] int InitialStock);

public record UpdateProductRequest(
    [Required, MaxLength(200)] string Name,
    [MaxLength(1000)] string? Description,
    [Range(0, 100_000_000)] decimal UnitPrice,
    TaxRate TaxRate,
    [Range(0, int.MaxValue)] int MinStock,
    bool IsActive);

public record StockMovementDto(int Id, int ProductId, string? ProductName, int Quantity, StockMovementType Type, string? Reason, string? UserName, DateTime CreatedAt)
{
    public static StockMovementDto From(StockMovement m) =>
        new(m.Id, m.ProductId, m.Product?.Name, m.Quantity, m.Type, m.Reason, m.UserName, m.CreatedAt);
}

public record CreateStockMovementRequest(int Quantity, StockMovementType Type, [MaxLength(500)] string? Reason);

// ---------- Customers ----------
public record CustomerDto(int Id, string Name, DocumentType DocumentType, string DocumentNumber, string? Email, string? Phone, string? Address)
{
    public static CustomerDto From(Customer c) => new(c.Id, c.Name, c.DocumentType, c.DocumentNumber, c.Email, c.Phone, c.Address);
}

public record SaveCustomerRequest(
    [Required, MaxLength(200)] string Name,
    DocumentType DocumentType,
    [Required, RegularExpression(@"^\d{6,12}$", ErrorMessage = "El documento debe tener entre 6 y 12 dígitos.")] string DocumentNumber,
    [EmailAddress, MaxLength(256)] string? Email,
    [MaxLength(50)] string? Phone,
    [MaxLength(500)] string? Address);

// ---------- Orders ----------
public record OrderLineDto(int ProductId, string ProductName, int Quantity, decimal UnitPrice, TaxRate TaxRate, decimal NetAmount);

public record TotalsDto(decimal NetExempt, decimal NetMinimum, decimal NetBasic, decimal TaxMinimum, decimal TaxBasic, decimal Subtotal, decimal TaxTotal, decimal Total);

public record OrderDto(
    int Id, int CustomerId, string? CustomerName, OrderStatus Status, DateTime CreatedAt, string? CreatedBy, string? Notes,
    IReadOnlyList<OrderLineDto> Lines, TotalsDto Totals, int? InvoiceId, string? InvoiceNumber)
{
    public static OrderDto From(Order o)
    {
        var t = o.Totals;
        return new OrderDto(
            o.Id, o.CustomerId, o.Customer?.Name, o.Status, o.CreatedAt, o.CreatedBy, o.Notes,
            o.Lines.Select(l => new OrderLineDto(l.ProductId, l.ProductName, l.Quantity, l.UnitPrice, l.TaxRate, l.NetAmount)).ToList(),
            new TotalsDto(t.NetExempt, t.NetMinimum, t.NetBasic, t.TaxMinimum, t.TaxBasic, t.Subtotal, t.TaxTotal, t.Total),
            o.Invoice?.Id, o.Invoice?.Number);
    }
}

public record CreateOrderLineRequest(int ProductId, [Range(1, 1_000_000)] int Quantity);
public record CreateOrderRequest(int CustomerId, [Required, MinLength(1)] List<CreateOrderLineRequest> Lines, [MaxLength(1000)] string? Notes);

// ---------- Invoices ----------
public record InvoiceDto(
    int Id, string Number, int OrderId, string? CustomerName, string? CustomerDocument, DateTime IssuedAt, string? IssuedBy,
    TotalsDto Totals)
{
    public static InvoiceDto From(Invoice i) => new(
        i.Id, i.Number, i.OrderId, i.Order?.Customer?.Name,
        i.Order?.Customer is { } c ? $"{c.DocumentType} {c.DocumentNumber}" : null,
        i.IssuedAt, i.IssuedBy,
        new TotalsDto(i.NetExempt, i.NetMinimum, i.NetBasic, i.TaxMinimum, i.TaxBasic, i.Subtotal, i.TaxTotal, i.Total));
}

public record CreateInvoiceRequest(int OrderId);

// ---------- Dashboard ----------
public record DashboardDto(
    int ActiveProducts, int LowStockProducts, int DraftOrders, int ConfirmedOrders,
    decimal SalesThisMonth, int InvoicesThisMonth, IReadOnlyList<ProductDto> LowStock);
