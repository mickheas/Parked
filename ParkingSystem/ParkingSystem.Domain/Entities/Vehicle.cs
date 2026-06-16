using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Entities;

public sealed class Vehicle : Entity
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public string LicensePlate { get; set; } = default!;

    public bool IsActive { get; set; } = true;

    public bool IsVerified { get; set; } = false;

    public Guid? RegisteredByGuardId { get; set; }

    public DateTime RegisteredAt { get; set; }

    public User? User { get; set; }

    public User? RegisteredByGuard { get; set; }

    public ICollection<ParkingSession> ParkingSessions { get; set; } = new List<ParkingSession>();

    public ICollection<VehicleDriver> AssociatedDrivers { get; set; } = new List<VehicleDriver>();
}
