using ParkingSystem.Domain.Common;
using ParkingSystem.Domain.Enums;

namespace ParkingSystem.Domain.Entities;

public sealed class Transaction : Entity
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public Guid? SessionId { get; set; } // Optional - if parking payment

    public decimal Amount { get; set; }

    public TransactionType Type { get; set; }

    public PaymentStatus Status { get; set; }

    public PaymentProvider? PaymentMethod { get; set; }

    public string? PaymentReference { get; set; } // External payment ID (TeleBirr/CBE)

    public DateTime DateUtc { get; set; }

    public User? User { get; set; }

    public ParkingSession? Session { get; set; }
}
