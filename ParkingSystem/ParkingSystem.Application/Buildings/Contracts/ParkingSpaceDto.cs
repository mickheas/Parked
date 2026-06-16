namespace ParkingSystem.Application.Buildings.Contracts;

public sealed record ParkingSpaceDto(
    Guid Id,
    string SpaceNumber,
    bool IsOccupied,
    string? CurrentVehiclePlate,
    DateTime? OccupiedSinceUtc);
