using System.Security.Claims;

namespace ParkingSystem.Application.Auth;

public interface IJwtTokenService
{
    (string Token, DateTime ExpiresAtUtc) CreateAccessToken(IEnumerable<Claim> claims);
    string GenerateRefreshToken();
}
