using System.Security.Claims;

namespace MiniErp.Api.Infrastructure;

public static class ClaimsExtensions
{
    public static string? UserName(this ClaimsPrincipal user) => user.Identity?.Name;
}
