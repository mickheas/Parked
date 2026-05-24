using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Events;

public sealed record OcrFailed(
    Guid CameraId,
    string Reason,
    string? ImageUrl,
    DateTime FailedAtUtc,
    DateTime OccurredOnUtc) : DomainEvent(OccurredOnUtc);
