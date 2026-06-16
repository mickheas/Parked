using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using ParkingSystem.Infrastructure.Identity;

namespace ParkingSystem.Infrastructure.Persistence;

/// <summary>
/// Seeds the Identity roles that must exist before any user can register.
/// Call <see cref="SeedAsync"/> from the application startup (after migrations run).
/// </summary>
public static class RoleSeeder
{
    /// <summary>
    /// The full set of roles recognised by the system.
    /// </summary>
    public static readonly string[] Roles =
    [
        "Driver",       // regular end-user who parks
        "BuildingOwner", // owns parking buildings; manages pricing & spaces
        "Guard",         // on-site staff who can register vehicles manually
        "Admin"          // system administrator
    ];

    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();

        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<ApplicationUser>>();

        foreach (var roleName in Roles)
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                var result = await roleManager.CreateAsync(new IdentityRole<Guid>(roleName)
                {
                    Id = Guid.NewGuid(),
                    NormalizedName = roleName.ToUpperInvariant()
                });

                if (result.Succeeded)
                    logger.LogInformation("Created role: {RoleName}", roleName);
                else
                    logger.LogError("Failed to create role {RoleName}: {Errors}",
                        roleName,
                        string.Join(", ", result.Errors.Select(e => e.Description)));
            }
        }
    }
}
