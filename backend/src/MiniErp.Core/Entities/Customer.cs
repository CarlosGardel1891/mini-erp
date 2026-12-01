namespace MiniErp.Core.Entities;

public enum DocumentType
{
    /// <summary>Cédula de identidad (individuals).</summary>
    CI = 1,
    /// <summary>Registro Único Tributario (companies).</summary>
    RUT = 2
}

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public DocumentType DocumentType { get; set; } = DocumentType.CI;
    public string DocumentNumber { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
}
