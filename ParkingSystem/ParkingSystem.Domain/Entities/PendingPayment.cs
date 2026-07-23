using ParkingSystem.Domain.Common;
using ParkingSystem.Domain.Enums;

namespace ParkingSystem.Domain.Entities;

public sealed class PendingPayment : Entity
{
    public Guid Id { get; set; }

    public Guid SessionId { get; set; }

    public Guid UserId { get; set; }

    public decimal Amount { get; set; }

    public DateTime DueDate { get; set; }

    public string? InvoiceReference { get; set; }

    public string? GatewayReferenceId { get; set; }

    public string? CheckoutUrl { get; set; }

    public PaymentStatus Status { get; set; }

    public int RemindersSent { get; set; }

    public DateTime CreatedAt { get; set; }

    public ParkingSession? Session { get; set; }

    public User? User { get; set; }
}
