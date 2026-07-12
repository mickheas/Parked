using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ParkingSystem.API.Auth;

public sealed class CameraApiKeyOptions : AuthenticationSchemeOptions
{
    public const string SchemeName = "CameraApiKey";
}

public sealed class CameraApiKeyAuthHandler : AuthenticationHandler<CameraApiKeyOptions>
{
    private const string ApiKeyHeaderName = "X-Camera-Api-Key";
    private const string ApiKeyQueryParamName = "apiKey";
    private readonly IConfiguration _configuration;

    public CameraApiKeyAuthHandler(
        IOptionsMonitor<CameraApiKeyOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder,
        ISystemClock clock,
        IConfiguration configuration)
        : base(options, logger, encoder, clock)
    {
        _configuration = configuration;
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        // 1. Try to get the API Key from headers or query parameters
        string? apiKey = null;

        if (Request.Headers.TryGetValue(ApiKeyHeaderName, out var headerValues))
        {
            apiKey = headerValues.FirstOrDefault();
        }

        if (string.IsNullOrEmpty(apiKey) && Request.Query.TryGetValue(ApiKeyQueryParamName, out var queryValues))
        {
            apiKey = queryValues.FirstOrDefault();
        }

        if (string.IsNullOrEmpty(apiKey))
        {
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        // 2. Validate the key against configuration
        // CameraApiKeys is configured as: "CameraApiKeys": { "CameraIdGuid": "ApiKeyString" }
        var apiKeysSection = _configuration.GetSection("CameraApiKeys");
        var matchedCamera = apiKeysSection.AsEnumerable()
            .FirstOrDefault(x => x.Value == apiKey);

        if (matchedCamera.Value == null)
        {
            Logger.LogWarning("Invalid camera API key attempted.");
            return Task.FromResult(AuthenticateResult.Fail("Invalid API Key."));
        }

        // The key path in config is like "CameraApiKeys:CameraIdGuid"
        var pathParts = matchedCamera.Key.Split(':');
        var cameraIdStr = pathParts.Last();

        if (!Guid.TryParse(cameraIdStr, out var cameraId))
        {
            Logger.LogWarning("Found matched API key, but Key '{Key}' is not a valid Guid.", matchedCamera.Key);
            return Task.FromResult(AuthenticateResult.Fail("Invalid Camera ID in configuration."));
        }

        // 3. Create claims principal representing the authenticated Camera
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, cameraId.ToString()),
            new Claim(ClaimTypes.Role, "Camera"),
            new Claim(ClaimTypes.Name, $"IoT Camera {cameraId}")
        };

        var identity = new ClaimsIdentity(claims, CameraApiKeyOptions.SchemeName);
        var principal = new ClaimsPrincipal(identity);
        var ticket = new AuthenticationTicket(principal, CameraApiKeyOptions.SchemeName);


        Logger.LogInformation("Camera {CameraId} authenticated successfully via API Key.", cameraId);
        return Task.FromResult(AuthenticateResult.Success(ticket));
    }
}
