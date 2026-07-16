using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.Enums;
using ParkingSystem.Domain.ValueObjects;
using ParkingSystem.Infrastructure.Identity;
using ParkingSystem.Infrastructure.Persistence;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class PrototypeSeedController : ControllerBase
{
    private readonly ParkingDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ILogger<PrototypeSeedController> _logger;

    public PrototypeSeedController(
        ParkingDbContext context,
        UserManager<ApplicationUser> userManager,
        ILogger<PrototypeSeedController> logger)
    {
        _context = context;
        _userManager = userManager;
        _logger = logger;
    }

    /// <summary>
    /// Resets the database and seeds a realistic Ethiopian smart parking scenario.
    /// Dev-only endpoint for live prototype demonstration.
    /// </summary>
    [HttpPost("demo")]
    public async Task<IActionResult> SeedDemo(CancellationToken ct)
    {
        _logger.LogInformation("Starting database reset and seeding for prototype...");

        try
        {
            // 1. Clear existing dynamic tables in order of dependency constraints
            await _context.RefreshTokens.ExecuteDeleteAsync(ct);
            await _context.Receipts.ExecuteDeleteAsync(ct);
            await _context.Transactions.ExecuteDeleteAsync(ct);
            await _context.PendingPayments.ExecuteDeleteAsync(ct);
            await _context.ParkingSessions.ExecuteDeleteAsync(ct);
            await _context.VehicleDrivers.ExecuteDeleteAsync(ct);
            await _context.Vehicles.ExecuteDeleteAsync(ct);
            
            // Set Camera references on spaces to null before deleting cameras
            var spacesList = await _context.ParkingSpaces.ToListAsync(ct);
            foreach (var space in spacesList)
            {
                space.CameraId = null;
            }
            await _context.SaveChangesAsync(ct);
            
            await _context.Cameras.ExecuteDeleteAsync(ct);
            await _context.ParkingSpaces.ExecuteDeleteAsync(ct);
            await _context.Buildings.ExecuteDeleteAsync(ct);
            await _context.PaymentAccounts.ExecuteDeleteAsync(ct);
            await _context.DomainUsers.ExecuteDeleteAsync(ct);

            // Clean up Identity Users except the main Administrator
            var users = await _userManager.Users.ToListAsync(ct);
            foreach (var u in users)
            {
                if (u.Email != "mikyasabebe76@gmail.com")
                {
                    await _userManager.DeleteAsync(u);
                }
            }

            // Ensure roles exist
            await RoleSeeder.SeedAsync(HttpContext.RequestServices);

            // Re-add default Admin to DomainUsers if they exist in Identity
            var adminAppUser = await _userManager.FindByEmailAsync("mikyasabebe76@gmail.com");
            if (adminAppUser is not null)
            {
                var adminDomainUser = new User
                {
                    Id = adminAppUser.Id,
                    FullName = adminAppUser.FullName,
                    Email = adminAppUser.Email!,
                    Phone = adminAppUser.PhoneNumber ?? string.Empty,
                    VehiclePlateNumber = string.Empty,
                    WalletBalance = 0m,
                    Role = UserRole.Admin
                };
                _context.DomainUsers.Add(adminDomainUser);
                await _context.SaveChangesAsync(ct);
            }

            // 2. Create Building Owner
            var ownerEmail = "bole_owner@parked.com";
            var ownerAppUser = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = ownerEmail,
                Email = ownerEmail,
                EmailConfirmed = true,
                FullName = "Bole Building Owner",
                VehiclePlateNumber = string.Empty,
                WalletBalance = 0m
            };
            await _userManager.CreateAsync(ownerAppUser, "Owner_Parked123!");
            await _userManager.AddToRoleAsync(ownerAppUser, "BuildingOwner");

            var ownerDomainUser = new User
            {
                Id = ownerAppUser.Id,
                FullName = ownerAppUser.FullName,
                Email = ownerAppUser.Email,
                Phone = "+251900112233",
                VehiclePlateNumber = string.Empty,
                WalletBalance = 0m,
                Role = UserRole.BuildingOwner
            };
            _context.DomainUsers.Add(ownerDomainUser);

            // 3. Create Guard
            var guardEmail = "guard_bole@parked.com";
            var guardAppUser = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = guardEmail,
                Email = guardEmail,
                EmailConfirmed = true,
                FullName = "Bole Gate Guard",
                VehiclePlateNumber = string.Empty,
                WalletBalance = 0m
            };
            await _userManager.CreateAsync(guardAppUser, "Guard_Parked123!");
            await _userManager.AddToRoleAsync(guardAppUser, "Guard");

            var guardDomainUser = new User
            {
                Id = guardAppUser.Id,
                FullName = guardAppUser.FullName,
                Email = guardAppUser.Email,
                Phone = "+251900445566",
                VehiclePlateNumber = string.Empty,
                WalletBalance = 0m,
                Role = UserRole.SecurityGuard
            };
            _context.DomainUsers.Add(guardDomainUser);

            // 4. Create Driver Abebe
            var abebeEmail = "driver_abebe@parked.com";
            var abebeAppUser = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = abebeEmail,
                Email = abebeEmail,
                EmailConfirmed = true,
                FullName = "Abebe Kebede",
                VehiclePlateNumber = "2|AA|B01243",
                WalletBalance = 550.00m
            };
            await _userManager.CreateAsync(abebeAppUser, "Driver_Parked123!");
            await _userManager.AddToRoleAsync(abebeAppUser, "Driver");

            var abebeDomainUser = new User
            {
                Id = abebeAppUser.Id,
                FullName = abebeAppUser.FullName,
                Email = abebeAppUser.Email,
                Phone = "+251911223344",
                VehiclePlateNumber = abebeAppUser.VehiclePlateNumber,
                WalletBalance = abebeAppUser.WalletBalance,
                Role = UserRole.User
            };
            _context.DomainUsers.Add(abebeDomainUser);

            // 5. Create Driver Chala
            var chalaEmail = "driver_chala@parked.com";
            var chalaAppUser = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = chalaEmail,
                Email = chalaEmail,
                EmailConfirmed = true,
                FullName = "Chala Gobena",
                VehiclePlateNumber = "2|AA|C98765",
                WalletBalance = 100.00m
            };
            await _userManager.CreateAsync(chalaAppUser, "Driver_Parked123!");
            await _userManager.AddToRoleAsync(chalaAppUser, "Driver");

            var chalaDomainUser = new User
            {
                Id = chalaAppUser.Id,
                FullName = chalaAppUser.FullName,
                Email = chalaAppUser.Email,
                Phone = "+251922334455",
                VehiclePlateNumber = chalaAppUser.VehiclePlateNumber,
                WalletBalance = chalaAppUser.WalletBalance,
                Role = UserRole.User
            };
            _context.DomainUsers.Add(chalaDomainUser);

            await _context.SaveChangesAsync(ct);

            // 6. Create Building "Bole Medhanialem Mall"
            var building = new Building
            {
                Id = Guid.NewGuid(),
                Name = "Bole Medhanialem Mall",
                Address = "Bole Road, Addis Ababa, Ethiopia",
                Location = new GeoLocation(9.0012m, 38.7845m),
                PricePerHour = 40.00m,
                TotalSpaces = 6,
                OwnerId = ownerDomainUser.Id,
                IsActive = true,
                ImageUrl = "https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?w=800"
            };
            _context.Buildings.Add(building);

            // Add spaces
            var spaces = new List<ParkingSpace>();
            for (int i = 1; i <= 6; i++)
            {
                spaces.Add(new ParkingSpace
                {
                    Id = Guid.NewGuid(),
                    BuildingId = building.Id,
                    SpaceNumber = $"A-{i}",
                    IsOccupied = false,
                    CurrentVehiclePlate = null,
                    OccupiedSinceUtc = null,
                    CameraId = null
                });
            }
            _context.ParkingSpaces.AddRange(spaces);
            await _context.SaveChangesAsync(ct);

            // 7. Create Cameras (using exact GUIDs mapped in appsettings.json for SignalR authentication)
            var entryCamId = Guid.Parse("c55efbe3-8ca1-4f36-a192-386df27dc684");
            var spaceCamId = Guid.Parse("e6ad9d08-cdbf-4a9f-b7a4-ef9c424075f1");

            var entryCamera = new Camera
            {
                Id = entryCamId,
                BuildingId = building.Id,
                SpaceId = null,
                Name = "Bole Entrance Gate Cam",
                IpAddress = "192.168.1.10",
                IsOnline = true,
                LastHeartbeat = DateTime.UtcNow,
                FirmwareVersion = "v1.0.8-proto",
                FailedDetections = 0
            };

            var spaceCamera = new Camera
            {
                Id = spaceCamId,
                BuildingId = building.Id,
                SpaceId = spaces[0].Id, // Links to space A-1
                Name = "Bole Space A-1 Cam",
                IpAddress = "192.168.1.11",
                IsOnline = true,
                LastHeartbeat = DateTime.UtcNow,
                FirmwareVersion = "v1.0.8-proto",
                FailedDetections = 0
            };

            _context.Cameras.AddRange(entryCamera, spaceCamera);
            await _context.SaveChangesAsync(ct);

            // Setup bidirectional link for Space A-1 and Space Camera
            spaces[0].CameraId = spaceCamera.Id;
            await _context.SaveChangesAsync(ct);

            // 8. Create Vehicles
            var abebeVehicle = new Vehicle
            {
                Id = Guid.NewGuid(),
                UserId = abebeDomainUser.Id,
                LicensePlate = "2|AA|B01243",
                IsActive = true,
                IsVerified = true,
                RegisteredAt = DateTime.UtcNow
            };

            var chalaVehicle = new Vehicle
            {
                Id = Guid.NewGuid(),
                UserId = chalaDomainUser.Id,
                LicensePlate = "2|AA|C98765",
                IsActive = true,
                IsVerified = true,
                RegisteredAt = DateTime.UtcNow
            };

            _context.Vehicles.AddRange(abebeVehicle, chalaVehicle);

            // 9. Add default payment account linkages
            var abebePaymentAcc = new PaymentAccount
            {
                Id = Guid.NewGuid(),
                UserId = abebeDomainUser.Id,
                Provider = PaymentProvider.TeleBirr,
                PhoneNumber = "+251911223344",
                IsVerified = true,
                IsDefault = true,
                LinkedAt = DateTime.UtcNow
            };

            var chalaPaymentAcc = new PaymentAccount
            {
                Id = Guid.NewGuid(),
                UserId = chalaDomainUser.Id,
                Provider = PaymentProvider.CBEBirr,
                PhoneNumber = "+251922334455",
                IsVerified = true,
                IsDefault = true,
                LinkedAt = DateTime.UtcNow
            };

            _context.PaymentAccounts.AddRange(abebePaymentAcc, chalaPaymentAcc);
            await _context.SaveChangesAsync(ct);

            _logger.LogInformation("Database seeded successfully!");

            return Ok(new { 
                message = "Prototype database reset and seeded successfully.",
                details = new {
                    building = building.Name,
                    spacesGenerated = spaces.Count,
                    camerasLinked = 2,
                    usersCreated = new List<object> {
                        new { role = "BuildingOwner", email = ownerEmail, name = ownerAppUser.FullName, balance = 0m, plate = string.Empty },
                        new { role = "Guard", email = guardEmail, name = guardAppUser.FullName, balance = 0m, plate = string.Empty },
                        new { role = "Driver (Abebe)", email = abebeEmail, name = abebeAppUser.FullName, balance = abebeAppUser.WalletBalance, plate = abebeAppUser.VehiclePlateNumber },
                        new { role = "Driver (Chala)", email = chalaEmail, name = chalaAppUser.FullName, balance = chalaAppUser.WalletBalance, plate = chalaAppUser.VehiclePlateNumber }
                    }
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to seed prototype data.");
            return StatusCode(StatusCodes.Status500InternalServerError, new { error = "Seeding failed.", details = ex.Message });
        }
    }
}
