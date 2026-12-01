using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MiniErp.Api.Dtos;
using MiniErp.Api.Infrastructure;
using MiniErp.Core.Entities;
using MiniErp.Core.Services;
using MiniErp.Infrastructure.Services;

namespace MiniErp.Api.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController(OrderService orders) : ControllerBase
{
    /// <summary>All roles can list orders; the warehouse uses confirmed orders as a picking list.</summary>
    [HttpGet]
    public async Task<IEnumerable<OrderDto>> GetAll([FromQuery] OrderStatus? status)
    {
        var query = orders.Query().AsNoTracking();
        if (status is not null) query = query.Where(o => o.Status == status);
        return (await query.OrderByDescending(o => o.CreatedAt).Take(500).ToListAsync()).Select(OrderDto.From);
    }

    [HttpGet("{id:int}")]
    public async Task<OrderDto> Get(int id) => OrderDto.From(await orders.GetAsync(id));

    [HttpPost]
    [Authorize(Roles = Roles.AdminOrSales)]
    public async Task<ActionResult<OrderDto>> Create(CreateOrderRequest request)
    {
        var order = await orders.CreateAsync(
            request.CustomerId,
            request.Lines.Select(l => (l.ProductId, l.Quantity)),
            request.Notes,
            User.UserName());
        return CreatedAtAction(nameof(Get), new { id = order.Id }, OrderDto.From(await orders.GetAsync(order.Id)));
    }

    [HttpPost("{id:int}/confirm")]
    [Authorize(Roles = Roles.AdminOrSales)]
    public async Task<OrderDto> Confirm(int id) => OrderDto.From(await orders.ConfirmAsync(id, User.UserName()));

    [HttpPost("{id:int}/cancel")]
    [Authorize(Roles = Roles.AdminOrSales)]
    public async Task<OrderDto> Cancel(int id) => OrderDto.From(await orders.CancelAsync(id, User.UserName()));
}
