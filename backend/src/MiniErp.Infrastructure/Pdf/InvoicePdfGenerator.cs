using System.Globalization;
using MiniErp.Core.Entities;
using MiniErp.Core.Services;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace MiniErp.Infrastructure.Pdf;

public class InvoicePdfGenerator : IInvoicePdfGenerator
{
    private static readonly CultureInfo Uy = CultureInfo.GetCultureInfo("es-UY");

    static InvoicePdfGenerator()
    {
        // Free for individuals and companies under USD 1M annual revenue.
        QuestPDF.Settings.License = LicenseType.Community;
    }

    private static string Money(decimal value) => "$ " + value.ToString("N2", Uy);

    public byte[] Generate(Invoice invoice, CompanyInfo company)
    {
        var order = invoice.Order ?? throw new ArgumentException("Invoice order must be loaded.", nameof(invoice));
        var customer = order.Customer ?? throw new ArgumentException("Order customer must be loaded.", nameof(invoice));
        var issuedLocal = TimeZoneInfo.ConvertTimeFromUtc(invoice.IssuedAt, UruguayTimeZone());

        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(36);
                page.DefaultTextStyle(t => t.FontSize(10));

                page.Header().Row(row =>
                {
                    row.RelativeItem().Column(col =>
                    {
                        col.Item().Text(company.Name).FontSize(18).Bold();
                        col.Item().Text($"RUT {company.Rut}");
                        col.Item().Text(company.Address);
                        col.Item().Text(company.Phone);
                    });
                    row.ConstantItem(180).Border(1).Padding(8).Column(col =>
                    {
                        col.Item().AlignCenter().Text("e-Factura").FontSize(14).Bold();
                        col.Item().AlignCenter().Text($"Nº {invoice.Number}");
                        col.Item().AlignCenter().Text(issuedLocal.ToString("dd/MM/yyyy HH:mm", Uy));
                        col.Item().AlignCenter().Text("Moneda: UYU");
                    });
                });

                page.Content().PaddingVertical(16).Column(col =>
                {
                    col.Spacing(12);

                    col.Item().Background(Colors.Grey.Lighten3).Padding(8).Column(c =>
                    {
                        c.Item().Text("Cliente").Bold();
                        c.Item().Text(customer.Name);
                        c.Item().Text($"{customer.DocumentType} {customer.DocumentNumber}");
                        if (!string.IsNullOrWhiteSpace(customer.Address))
                            c.Item().Text(customer.Address);
                        c.Item().Text($"Pedido #{order.Id}");
                    });

                    col.Item().Table(table =>
                    {
                        table.ColumnsDefinition(cols =>
                        {
                            cols.RelativeColumn(5);
                            cols.RelativeColumn(1);
                            cols.RelativeColumn(2);
                            cols.RelativeColumn(1);
                            cols.RelativeColumn(2);
                        });

                        table.Header(h =>
                        {
                            h.Cell().BorderBottom(1).PaddingVertical(4).Text("Descripción").Bold();
                            foreach (var title in new[] { "Cant.", "Precio unit.", "IVA", "Importe" })
                                h.Cell().BorderBottom(1).PaddingVertical(4).AlignRight().Text(title).Bold();
                        });

                        foreach (var line in order.Lines)
                        {
                            table.Cell().PaddingVertical(3).Text(line.ProductName);
                            table.Cell().PaddingVertical(3).AlignRight().Text(line.Quantity.ToString(Uy));
                            table.Cell().PaddingVertical(3).AlignRight().Text(Money(line.UnitPrice));
                            table.Cell().PaddingVertical(3).AlignRight().Text($"{(int)line.TaxRate}%");
                            table.Cell().PaddingVertical(3).AlignRight().Text(Money(line.NetAmount));
                        }
                    });

                    col.Item().AlignRight().Width(240).Column(t =>
                    {
                        void Row(string label, decimal value, bool bold = false)
                        {
                            t.Item().Row(r =>
                            {
                                var l = r.RelativeItem().Text(label);
                                var v = r.RelativeItem().AlignRight().Text(Money(value));
                                if (bold) { l.Bold(); v.Bold(); }
                            });
                        }

                        if (invoice.NetExempt != 0) Row("Neto exento", invoice.NetExempt);
                        if (invoice.NetMinimum != 0) Row("Neto IVA mínimo (10%)", invoice.NetMinimum);
                        if (invoice.NetBasic != 0) Row("Neto IVA básico (22%)", invoice.NetBasic);
                        if (invoice.TaxMinimum != 0) Row("IVA 10%", invoice.TaxMinimum);
                        if (invoice.TaxBasic != 0) Row("IVA 22%", invoice.TaxBasic);
                        t.Item().PaddingTop(4).BorderTop(1).Row(r =>
                        {
                            r.RelativeItem().Text("TOTAL").Bold().FontSize(12);
                            r.RelativeItem().AlignRight().Text(Money(invoice.Total)).Bold().FontSize(12);
                        });
                    });
                });

                page.Footer().AlignCenter().Text(t =>
                {
                    t.Span("Documento de demostración, sin validez fiscal. Página ");
                    t.CurrentPageNumber();
                    t.Span(" de ");
                    t.TotalPages();
                });
            });
        }).GeneratePdf();
    }

    private static TimeZoneInfo UruguayTimeZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("America/Montevideo"); }
        catch (TimeZoneNotFoundException) { return TimeZoneInfo.CreateCustomTimeZone("UY", TimeSpan.FromHours(-3), "Uruguay", "Uruguay"); }
    }
}
