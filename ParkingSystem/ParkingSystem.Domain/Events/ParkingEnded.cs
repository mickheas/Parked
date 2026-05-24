using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Events;

public sealed record ParkingEnded(
    Guid SessionId,
    Guid UserId,
    Guid SpaceId,
    DateTime ExitTimeUtc,
    DateTime OccurredOnUtc) : DomainEvent(OccurredOnUtc);
