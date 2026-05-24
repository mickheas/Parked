using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Events;

public sealed record PaymentDue(
    Guid SessionId,
    Guid UserId,
    decimal Amount,
    DateTime DueDate,
    DateTime OccurredOnUtc) : DomainEvent(OccurredOnUtc);
