using System;
using MediatR;

namespace ParkingSystem.Domain.Common;

public interface IDomainEvent : INotification
{
    DateTime OccurredOnUtc { get; }
}
