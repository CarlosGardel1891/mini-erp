using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MiniErp.Api.Dtos;
using MiniErp.Api.Infrastructure;
using MiniErp.Core.Services;
using MiniErp.Infrastructure.Services;

namespace MiniErp.Api.Controllers;

[ApiController]
[Route("api/invoices")]
[Authorize(Roles = Roles.AdminOrSales)]
public class InvoicesController(InvoiceService invoices, IInvoicePdfGenerator pdf, IOptions<CompanyInfo> company) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<InvoiceDto>> GetAll() =>
        (await invoices.Query().AsNoTracking().OrderByDescending(i => i.Sequence).Take(500).ToListAsync())
        .Select(InvoiceDto.From);

    [HttpGet("{id:int}")]
    public async Task<InvoiceDto> Get(int id) => InvoiceDto.From(await invoices.GetAsync(id));

    [HttpPost]
    public async Task<ActionResult<InvoiceDto>> Create(CreateInvoiceRequest request)
    {
        var invoice = await invoices.CreateFromOrderAsync(request.OrderId, User.UserName());
        return CreatedAtAction(nameof(Get), new { id = invoice.Id }, InvoiceDto.From(invoice));
    }

    [HttpGet("{id:int}/pdf")]
    public async Task<IActionResult> Pdf(int id)
    {
        var invoice = await invoices.GetAsync(id);
        var bytes = pdf.Generate(invoice, company.Value);
        return File(bytes, "application/pdf", $"factura-{invoice.Number}.pdf");
    }
}
