using System;

namespace ParkingSystem.Domain.Common;

public interface IDomainEvent
{
    DateTime OccurredOnUtc { get; }
}
