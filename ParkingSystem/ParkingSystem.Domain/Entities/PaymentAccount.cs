using ParkingSystem.Domain.Common;
using ParkingSystem.Domain.Enums;

namespace ParkingSystem.Domain.Entities;

public sealed class PaymentAccount : Entity
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public PaymentProvider Provider { get; set; }

    public string PhoneNumber { get; set; } = default!;

    public bool IsVerified { get; set; }

    public bool IsDefault { get; set; }

    public DateTime LinkedAt { get; set; }

    public User? User { get; set; }
}
