using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MiniErp.Api.Dtos;
using MiniErp.Core.Entities;
using MiniErp.Core.Exceptions;
using MiniErp.Core.Services;
using MiniErp.Infrastructure.Data;

namespace MiniErp.Api.Controllers;

[ApiController]
[Route("api/customers")]
[Authorize(Roles = Roles.AdminOrSales)]
public class CustomersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<CustomerDto>> GetAll([FromQuery] string? search)
    {
        var query = db.Customers.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(c => c.Name.Contains(search) || c.DocumentNumber.Contains(search));
        return (await query.OrderBy(c => c.Name).Take(500).ToListAsync()).Select(CustomerDto.From);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CustomerDto>> Get(int id)
    {
        var customer = await db.Customers.FindAsync(id);
        return customer is null ? NotFound() : CustomerDto.From(customer);
    }

    [HttpPost]
    public async Task<ActionResult<CustomerDto>> Create(SaveCustomerRequest request)
    {
        await EnsureUniqueDocument(request, null);
        var customer = new Customer();
        Apply(customer, request);
        db.Customers.Add(customer);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { id = customer.Id }, CustomerDto.From(customer));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<CustomerDto>> Update(int id, SaveCustomerRequest request)
    {
        var customer = await db.Customers.FindAsync(id) ?? throw new NotFoundException("Cliente no encontrado.");
        await EnsureUniqueDocument(request, id);
        Apply(customer, request);
        await db.SaveChangesAsync();
        return CustomerDto.From(customer);
    }

    private async Task EnsureUniqueDocument(SaveCustomerRequest request, int? currentId)
    {
        if (await db.Customers.AnyAsync(c => c.DocumentType == request.DocumentType && c.DocumentNumber == request.DocumentNumber && c.Id != currentId))
            throw new DomainException($"Ya existe un cliente con {request.DocumentType} {request.DocumentNumber}.");
    }

    private static void Apply(Customer c, SaveCustomerRequest r)
    {
        c.Name = r.Name.Trim();
        c.DocumentType = r.DocumentType;
        c.DocumentNumber = r.DocumentNumber;
        c.Email = r.Email;
        c.Phone = r.Phone;
        c.Address = r.Address;
    }
}
