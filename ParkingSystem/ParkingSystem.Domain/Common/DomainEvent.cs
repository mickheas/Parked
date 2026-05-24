using System;

namespace ParkingSystem.Domain.Common;

public abstract record DomainEvent(DateTime OccurredOnUtc) : IDomainEvent;
