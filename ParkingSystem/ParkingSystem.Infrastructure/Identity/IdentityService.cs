using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.Enums;

namespace ParkingSystem.Infrastructure.Identity;

public sealed class IdentityService : IIdentityService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IParkingDbContext _db;

    public IdentityService(UserManager<ApplicationUser> userManager, IParkingDbContext db)
    {
        _userManager = userManager;
        _db = db;
    }

    public async Task<Guid?> FindUserIdByPhoneAsync(string phone, CancellationToken cancellationToken)
    {
        var user = await _userManager.Users
            .FirstOrDefaultAsync(u => u.PhoneNumber == phone, cancellationToken);
        return user?.Id;
    }

    public async Task<Guid> CreateProvisionalUserAsync(string phone, CancellationToken cancellationToken)
    {
        var provisionalEmail = $"provisional_{phone}@parked.com";
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = provisionalEmail,
            Email = provisionalEmail,
            PhoneNumber = phone,
            PhoneNumberConfirmed = true,
            FullName = "Provisional User",
            VehiclePlateNumber = string.Empty,
            WalletBalance = 0m
        };

        // Create the identity user with a strong provisional password
        var tempPassword = $"Prov_{Guid.NewGuid():N}!1";
        var createResult = await _userManager.CreateAsync(user, tempPassword);
        if (!createResult.Succeeded)
        {
            var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Failed to create provisional user: {errors}");
        }

        await _userManager.AddToRoleAsync(user, "Driver");

        // Also create the matching domain User entity
        var domainUser = new User
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email!,
            Phone = user.PhoneNumber!,
            VehiclePlateNumber = user.VehiclePlateNumber,
            WalletBalance = user.WalletBalance,
            Role = UserRole.User
        };

        _db.DomainUsers.Add(domainUser);
        await _db.SaveChangesAsync(cancellationToken);

        return user.Id;
    }

    public async Task<string?> GetUserFullNameAsync(Guid userId, CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        return user?.FullName;
    }

    public async Task<string?> GetUserPhoneAsync(Guid userId, CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        return user?.PhoneNumber;
    }
}
