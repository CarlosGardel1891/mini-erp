using MiniErp.Core.Entities;

namespace MiniErp.Core.Services;

public interface IInvoicePdfGenerator
{
    /// <summary>Renders an invoice (with its order, lines and customer loaded) to PDF bytes.</summary>
    byte[] Generate(Invoice invoice, CompanyInfo company);
}

public class CompanyInfo
{
    public string Name { get; set; } = "Mini ERP S.A.";
    public string Rut { get; set; } = "210000000012";
    public string Address { get; set; } = "Av. 18 de Julio 1234, Montevideo";
    public string Phone { get; set; } = "+598 2900 0000";
}
