using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Events;

public sealed record VehicleDeparted(
    Guid CameraId,
    string LicensePlate,
    Guid? SpaceId,
    DateTime DepartedAtUtc,
    string? ImageUrl,
    DateTime OccurredOnUtc) : DomainEvent(OccurredOnUtc);
