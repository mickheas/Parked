using Microsoft.AspNetCore.Identity;

namespace ParkingSystem.Infrastructure.Identity;

public sealed class ApplicationUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = default!;

    public string VehiclePlateNumber { get; set; } = default!;

    public decimal WalletBalance { get; set; }
}
