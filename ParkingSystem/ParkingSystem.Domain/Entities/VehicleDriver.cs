using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Entities;

public sealed class VehicleDriver : Entity
{
    public Guid VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }

    public Guid DriverId { get; set; }
    public User? Driver { get; set; }

    public DateTime LinkedAt { get; set; }
}
