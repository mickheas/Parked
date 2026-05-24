using ParkingSystem.Domain.Common;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Domain.Entities;

public sealed class ParkingSession : Entity
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public Guid VehicleId { get; set; }

    public Guid SpaceId { get; set; }

    public DateTime EntryTimeUtc { get; set; }

    public DateTime BillingStartTimeUtc { get; set; } // EntryTime + 5 min grace period

    public DateTime? ExitTimeUtc { get; set; }

    public DateTime? BillingEndTimeUtc { get; set; } // ExitTime (if duration > 5 min)

    public decimal TotalAmount { get; set; }

    public bool IsPaid { get; set; }

    public DateTime? PaymentDueDate { get; set; } // ExitTime + 5 min

    public string? EntryImageUrl { get; set; } // For disputes

    public string? ExitImageUrl { get; set; } // For disputes

    public User? User { get; set; }

    public Vehicle? Vehicle { get; set; }

    public ParkingSpace? Space { get; set; }

    public Receipt? Receipt { get; set; }

    public void MarkStarted()
    {
        AddDomainEvent(new ParkingStarted(Id, UserId, SpaceId, EntryTimeUtc, DateTime.UtcNow));
    }

    public void MarkEnded(DateTime endedAtUtc)
    {
        AddDomainEvent(new ParkingEnded(Id, UserId, SpaceId, ExitTimeUtc ?? endedAtUtc, endedAtUtc));
    }
}
