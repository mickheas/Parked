using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Events;

public sealed record VehicleDetected(
    Guid CameraId,
    string LicensePlate,
    Guid? SpaceId,
    DateTime DetectedAtUtc,
    string? ImageUrl,
    DateTime OccurredOnUtc) : DomainEvent(OccurredOnUtc);
