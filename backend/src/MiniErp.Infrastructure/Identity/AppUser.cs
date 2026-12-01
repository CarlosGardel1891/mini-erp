using Microsoft.AspNetCore.Identity;

namespace MiniErp.Infrastructure.Identity;

public class AppUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
}
