using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Events;

public sealed record ParkingStarted(
    Guid SessionId,
    Guid UserId,
    Guid SpaceId,
    DateTime EntryTimeUtc,
    DateTime OccurredOnUtc) : DomainEvent(OccurredOnUtc);
