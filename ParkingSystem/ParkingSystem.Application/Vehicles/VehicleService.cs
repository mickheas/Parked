using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Auth;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Application.Vehicles.Contracts;
using ParkingSystem.Domain.Entities;

namespace ParkingSystem.Application.Vehicles;

public sealed class VehicleService : IVehicleService
{
    private readonly IParkingDbContext _db;
    private readonly IIdentityService _identityService;

    public VehicleService(IParkingDbContext db, IIdentityService identityService)
    {
        _db = db;
        _identityService = identityService;
    }

    public async Task<VehicleDto> RegisterVehicleAsync(string licensePlate, Guid userId, CancellationToken cancellationToken)
    {
        // 1. Validate plate format
        if (!PlateNumberValidator.IsValid(licensePlate))
            throw new InvalidOperationException($"Vehicle plate '{licensePlate}' must follow the format: {{Code}}|{{Region}}|{{Serial}} (e.g. 2|AA|B01243).");

        var normalisedPlate = PlateNumberValidator.Normalise(licensePlate);

        // 2. Check if plate is already registered
        var existingVehicle = await _db.Vehicles
            .FirstOrDefaultAsync(v => v.LicensePlate == normalisedPlate, cancellationToken);

        if (existingVehicle is not null)
        {
            if (existingVehicle.IsActive)
            {
                if (existingVehicle.UserId == userId)
                {
                    // Already registered to this user, return DTO
                    return await MapToDtoAsync(existingVehicle, cancellationToken);
                }
                throw new InvalidOperationException("License plate is already registered to another active account. Please contact support to transfer ownership.");
            }
            else
            {
                // Re-activate and transfer/assign to this user
                existingVehicle.IsActive = true;
                existingVehicle.UserId = userId;
                existingVehicle.IsVerified = false; // reset verification status since ownership changed/reactivated from home
                existingVehicle.RegisteredByGuardId = null;
                existingVehicle.RegisteredAt = DateTime.UtcNow;

                await _db.SaveChangesAsync(cancellationToken);
                return await MapToDtoAsync(existingVehicle, cancellationToken);
            }
        }

        // 3. Create the vehicle
        var vehicle = new Vehicle
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            LicensePlate = normalisedPlate,
            IsActive = true,
            IsVerified = false, // home registration defaults to false
            RegisteredAt = DateTime.UtcNow,
            RegisteredByGuardId = null
        };

        _db.Vehicles.Add(vehicle);
        await _db.SaveChangesAsync(cancellationToken);

        return await MapToDtoAsync(vehicle, cancellationToken);
    }

    public async Task<VehicleDto> GuardRegisterVehicleAsync(string licensePlate, string phone, Guid guardUserId, CancellationToken cancellationToken)
    {
        // 1. Validate plate format
        if (!PlateNumberValidator.IsValid(licensePlate))
            throw new InvalidOperationException($"Vehicle plate '{licensePlate}' must follow the format: {{Code}}|{{Region}}|{{Serial}} (e.g. 2|AA|B01243).");

        var normalisedPlate = PlateNumberValidator.Normalise(licensePlate);

        // 2. Validate phone format
        if (!PhoneNumberValidator.IsValid(phone))
            throw new InvalidOperationException($"Phone number '{phone}' is not in a valid format.");

        // 3. Resolve user by phone or create provisional user
        var targetUserId = await _identityService.FindUserIdByPhoneAsync(phone, cancellationToken);
        if (targetUserId is null)
        {
            targetUserId = await _identityService.CreateProvisionalUserAsync(phone, cancellationToken);
        }

        // 4. Check if plate is already registered
        var existingVehicle = await _db.Vehicles
            .FirstOrDefaultAsync(v => v.LicensePlate == normalisedPlate, cancellationToken);

        if (existingVehicle is not null)
        {
            if (existingVehicle.IsActive)
            {
                if (existingVehicle.UserId == targetUserId)
                {
                    // If not verified, verify it since guard registered it on-site
                    if (!existingVehicle.IsVerified)
                    {
                        existingVehicle.IsVerified = true;
                        existingVehicle.RegisteredByGuardId = guardUserId;
                        await _db.SaveChangesAsync(cancellationToken);
                    }
                    return await MapToDtoAsync(existingVehicle, cancellationToken);
                }
                throw new InvalidOperationException("License plate is already registered to another active account. Please contact support to transfer ownership.");
            }
            else
            {
                // Re-activate and transfer
                existingVehicle.IsActive = true;
                existingVehicle.UserId = targetUserId.Value;
                existingVehicle.IsVerified = true; // on-site guard registration is immediately verified
                existingVehicle.RegisteredByGuardId = guardUserId;
                existingVehicle.RegisteredAt = DateTime.UtcNow;

                await _db.SaveChangesAsync(cancellationToken);
                return await MapToDtoAsync(existingVehicle, cancellationToken);
            }
        }

        // 5. Create new vehicle
        var vehicle = new Vehicle
        {
            Id = Guid.NewGuid(),
            UserId = targetUserId.Value,
            LicensePlate = normalisedPlate,
            IsActive = true,
            IsVerified = true, // on-site guard registration is immediately verified
            RegisteredAt = DateTime.UtcNow,
            RegisteredByGuardId = guardUserId
        };

        _db.Vehicles.Add(vehicle);
        await _db.SaveChangesAsync(cancellationToken);

        return await MapToDtoAsync(vehicle, cancellationToken);
    }

    public async Task<VehicleDto> VerifyVehicleAsync(Guid vehicleId, CancellationToken cancellationToken)
    {
        var vehicle = await _db.Vehicles
            .FirstOrDefaultAsync(v => v.Id == vehicleId, cancellationToken)
            ?? throw new KeyNotFoundException("Vehicle not found.");

        if (!vehicle.IsActive)
            throw new InvalidOperationException("Cannot verify an inactive vehicle.");

        if (!vehicle.IsVerified)
        {
            vehicle.IsVerified = true;
            await _db.SaveChangesAsync(cancellationToken);
        }

        return await MapToDtoAsync(vehicle, cancellationToken);
    }

    public async Task<VehicleDto> AddAssociatedDriverAsync(Guid vehicleId, string driverPhone, Guid currentUserId, CancellationToken cancellationToken)
    {
        var vehicle = await _db.Vehicles
            .FirstOrDefaultAsync(v => v.Id == vehicleId, cancellationToken)
            ?? throw new KeyNotFoundException("Vehicle not found.");

        if (!vehicle.IsActive)
            throw new InvalidOperationException("Cannot add driver to an inactive vehicle.");

        // Only the primary owner can associate other drivers
        if (vehicle.UserId != currentUserId)
            throw new UnauthorizedAccessException("Only the primary owner of the vehicle can associate other drivers.");

        if (!PhoneNumberValidator.IsValid(driverPhone))
            throw new InvalidOperationException($"Phone number '{driverPhone}' is not in a valid format.");

        var driverUserId = await _identityService.FindUserIdByPhoneAsync(driverPhone, cancellationToken)
            ?? throw new InvalidOperationException("The phone number is not registered in the system. The driver must have a registered account first.");

        // Check if the user is attempting to associate themselves as a driver (redundant)
        if (driverUserId == vehicle.UserId)
            throw new InvalidOperationException("The primary owner is already associated with the vehicle.");

        // Check if association already exists
        var existingLink = await _db.VehicleDrivers
            .FirstOrDefaultAsync(vd => vd.VehicleId == vehicleId && vd.DriverId == driverUserId, cancellationToken);

        if (existingLink is null)
        {
            var link = new VehicleDriver
            {
                VehicleId = vehicleId,
                DriverId = driverUserId,
                LinkedAt = DateTime.UtcNow
            };

            _db.VehicleDrivers.Add(link);
            await _db.SaveChangesAsync(cancellationToken);
        }

        return await MapToDtoAsync(vehicle, cancellationToken);
    }

    public async Task<IEnumerable<VehicleDto>> GetUserVehiclesAsync(Guid userId, CancellationToken cancellationToken)
    {
        // 1. Get owned vehicles
        var ownedVehicles = await _db.Vehicles
            .Where(v => v.UserId == userId && v.IsActive)
            .ToListAsync(cancellationToken);

        // 2. Get associated vehicles
        var associatedLinks = await _db.VehicleDrivers
            .Where(vd => vd.DriverId == userId && vd.Vehicle!.IsActive)
            .Select(vd => vd.Vehicle!)
            .ToListAsync(cancellationToken);

        // Combine, distinct on ID
        var allVehicles = ownedVehicles.Union(associatedLinks)
            .GroupBy(v => v.Id)
            .Select(g => g.First())
            .ToList();

        var dtos = new List<VehicleDto>();
        foreach (var v in allVehicles)
        {
            dtos.Add(await MapToDtoAsync(v, cancellationToken));
        }

        return dtos;
    }

    public async Task<VehicleDto> DeactivateVehicleAsync(Guid vehicleId, Guid currentUserId, CancellationToken cancellationToken)
    {
        var vehicle = await _db.Vehicles
            .FirstOrDefaultAsync(v => v.Id == vehicleId, cancellationToken)
            ?? throw new KeyNotFoundException("Vehicle not found.");

        // Only primary owner can deactivate the vehicle
        if (vehicle.UserId != currentUserId)
            throw new UnauthorizedAccessException("Only the primary owner can deactivate/remove the vehicle.");

        if (vehicle.IsActive)
        {
            vehicle.IsActive = false;

            // Remove all associated drivers
            var links = await _db.VehicleDrivers
                .Where(vd => vd.VehicleId == vehicleId)
                .ToListAsync(cancellationToken);
            _db.VehicleDrivers.RemoveRange(links);

            await _db.SaveChangesAsync(cancellationToken);
        }

        return await MapToDtoAsync(vehicle, cancellationToken);
    }

    public async Task<VehicleDto?> FindVehicleByPlateAsync(string licensePlate, CancellationToken cancellationToken)
    {
        var normalisedPlate = PlateNumberValidator.Normalise(licensePlate);
        var vehicle = await _db.Vehicles
            .FirstOrDefaultAsync(v => v.LicensePlate == normalisedPlate && v.IsActive, cancellationToken);

        if (vehicle is null)
            return null;

        return await MapToDtoAsync(vehicle, cancellationToken);
    }

    private async Task<VehicleDto> MapToDtoAsync(Vehicle vehicle, CancellationToken cancellationToken)
    {
        var ownerName = await _identityService.GetUserFullNameAsync(vehicle.UserId, cancellationToken) ?? "Unknown";

        // Get associated driver phones
        var driverIds = await _db.VehicleDrivers
            .Where(vd => vd.VehicleId == vehicle.Id)
            .Select(vd => vd.DriverId)
            .ToListAsync(cancellationToken);

        var phones = new List<string>();
        foreach (var id in driverIds)
        {
            var phone = await _identityService.GetUserPhoneAsync(id, cancellationToken);
            if (phone is not null)
            {
                phones.Add(phone);
            }
        }

        return new VehicleDto(
            vehicle.Id,
            vehicle.LicensePlate,
            vehicle.UserId,
            ownerName,
            vehicle.IsActive,
            vehicle.IsVerified,
            vehicle.RegisteredAt,
            vehicle.RegisteredByGuardId,
            phones
        );
    }
}
