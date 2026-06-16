namespace ParkingSystem.Application.Common.Interfaces;

public interface IIdentityService
{
    Task<Guid?> FindUserIdByPhoneAsync(string phone, CancellationToken cancellationToken);
    Task<Guid> CreateProvisionalUserAsync(string phone, CancellationToken cancellationToken);
    Task<string?> GetUserFullNameAsync(Guid userId, CancellationToken cancellationToken);
    Task<string?> GetUserPhoneAsync(Guid userId, CancellationToken cancellationToken);
}
