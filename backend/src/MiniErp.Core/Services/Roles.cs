namespace MiniErp.Core.Services;

public static class Roles
{
    public const string Admin = "Admin";
    public const string Sales = "Vendedor";
    public const string Warehouse = "Deposito";

    public static readonly string[] All = [Admin, Sales, Warehouse];

    // Combined role strings for [Authorize(Roles = ...)].
    public const string AdminOrSales = Admin + "," + Sales;
    public const string AdminOrWarehouse = Admin + "," + Warehouse;
}
