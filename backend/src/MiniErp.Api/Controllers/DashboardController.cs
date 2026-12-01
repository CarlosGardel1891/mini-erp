using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MiniErp.Api.Dtos;
using MiniErp.Core.Entities;
using MiniErp.Infrastructure.Data;

namespace MiniErp.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public class DashboardController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<DashboardDto> Get()
    {
        var now = DateTime.UtcNow;
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var lowStock = await db.Products.AsNoTracking()
            .Where(p => p.IsActive && p.Stock <= p.MinStock)
            .OrderBy(p => p.Stock).ToListAsync();

        // Sum client-side: SQLite cannot aggregate decimals server-side.
        var monthInvoices = await db.Invoices.AsNoTracking()
            .Where(i => i.IssuedAt >= monthStart).Select(i => i.Total).ToListAsync();

        return new DashboardDto(
            await db.Products.CountAsync(p => p.IsActive),
            lowStock.Count,
            await db.Orders.CountAsync(o => o.Status == OrderStatus.Draft),
            await db.Orders.CountAsync(o => o.Status == OrderStatus.Confirmed),
            monthInvoices.Sum(),
            monthInvoices.Count,
            lowStock.Take(10).Select(ProductDto.From).ToList());
    }
}
