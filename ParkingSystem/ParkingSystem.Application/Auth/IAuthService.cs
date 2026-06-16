using ParkingSystem.Application.Auth.Contracts;

namespace ParkingSystem.Application.Auth;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken);
    Task<AuthResponse> LoginWithRoleAsync(LoginRequest request, string requiredRole, CancellationToken cancellationToken);
    Task<AuthResponse> RefreshAsync(RefreshTokenRequest request, CancellationToken cancellationToken);
    Task<AuthResponse> RegisterOwnerAsync(RegisterOwnerRequest request, CancellationToken cancellationToken);
    Task<AuthResponse> RegisterGuardAsync(RegisterGuardRequest request, CancellationToken cancellationToken);
    Task<AuthResponse> CreateGuardAsync(CreateGuardRequest request, CancellationToken cancellationToken);
}
