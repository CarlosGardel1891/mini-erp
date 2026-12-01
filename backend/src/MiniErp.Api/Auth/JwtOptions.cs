namespace MiniErp.Api.Auth;

public class JwtOptions
{
    public string Issuer { get; set; } = "mini-erp";
    public string Audience { get; set; } = "mini-erp";

    /// <summary>HMAC signing key. Must be at least 32 characters. Set via configuration / Key Vault in production.</summary>
    public string Key { get; set; } = string.Empty;
    public int ExpirationMinutes { get; set; } = 480;
}
