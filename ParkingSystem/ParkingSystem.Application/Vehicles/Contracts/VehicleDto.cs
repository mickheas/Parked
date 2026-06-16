namespace ParkingSystem.Application.Vehicles.Contracts;

public sealed record VehicleDto(
    Guid Id,
    string LicensePlate,
    Guid UserId,
    string OwnerName,
    bool IsActive,
    bool IsVerified,
    DateTime RegisteredAt,
    Guid? RegisteredByGuardId,
    List<string> AssociatedDriverPhones);
