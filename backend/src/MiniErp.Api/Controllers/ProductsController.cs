using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MiniErp.Api.Dtos;
using MiniErp.Api.Infrastructure;
using MiniErp.Core.Entities;
using MiniErp.Core.Exceptions;
using MiniErp.Core.Services;
using MiniErp.Infrastructure.Data;
using MiniErp.Infrastructure.Services;

namespace MiniErp.Api.Controllers;

[ApiController]
[Route("api/products")]
[Authorize]
public class ProductsController(AppDbContext db, ProductService products) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<ProductDto>> GetAll([FromQuery] string? search, [FromQuery] bool lowStockOnly = false, [FromQuery] bool includeInactive = false)
    {
        var query = db.Products.AsNoTracking();
        if (!includeInactive) query = query.Where(p => p.IsActive);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(p => p.Name.Contains(search) || p.Sku.Contains(search));
        if (lowStockOnly) query = query.Where(p => p.Stock <= p.MinStock);

        return (await query.OrderBy(p => p.Name).Take(500).ToListAsync()).Select(ProductDto.From);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> Get(int id)
    {
        var product = await db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id);
        return product is null ? NotFound() : ProductDto.From(product);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<ProductDto>> Create(CreateProductRequest request)
    {
        var product = new Product
        {
            Sku = request.Sku.Trim().ToUpperInvariant(),
            Name = request.Name.Trim(),
            Description = request.Description,
            UnitPrice = request.UnitPrice,
            TaxRate = request.TaxRate,
            MinStock = request.MinStock
        };
        await products.CreateAsync(product, request.InitialStock, User.UserName());
        return CreatedAtAction(nameof(Get), new { id = product.Id }, ProductDto.From(product));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<ProductDto>> Update(int id, UpdateProductRequest request)
    {
        var product = await db.Products.FindAsync(id) ?? throw new NotFoundException("Producto no encontrado.");
        product.Name = request.Name.Trim();
        product.Description = request.Description;
        product.UnitPrice = request.UnitPrice;
        product.TaxRate = request.TaxRate;
        product.MinStock = request.MinStock;
        product.IsActive = request.IsActive;
        await db.SaveChangesAsync();
        return ProductDto.From(product);
    }

    [HttpGet("{id:int}/movements")]
    public async Task<IEnumerable<StockMovementDto>> GetMovements(int id) =>
        (await db.StockMovements.AsNoTracking().Include(m => m.Product)
            .Where(m => m.ProductId == id)
            .OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id)
            .Take(200).ToListAsync())
        .Select(StockMovementDto.From);

    [HttpPost("{id:int}/movements")]
    [Authorize(Roles = Roles.AdminOrWarehouse)]
    public async Task<ActionResult<StockMovementDto>> AddMovement(int id, CreateStockMovementRequest request)
    {
        var movement = await products.RegisterMovementAsync(id, request.Quantity, request.Type, request.Reason, User.UserName());
        return StockMovementDto.From(movement);
    }
}
