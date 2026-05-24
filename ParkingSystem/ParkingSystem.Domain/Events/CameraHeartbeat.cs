using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Events;

public sealed record CameraHeartbeat(
    Guid CameraId,
    bool IsOnline,
    DateTime HeartbeatTime,
    DateTime OccurredOnUtc) : DomainEvent(OccurredOnUtc);
