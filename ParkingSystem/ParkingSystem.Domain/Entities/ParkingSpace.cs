using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Entities;

public sealed class ParkingSpace : Entity
{
    public Guid Id { get; set; }

    public Guid BuildingId { get; set; }

    public string SpaceNumber { get; set; } = default!;

    public bool IsOccupied { get; set; }

    public string? CurrentVehiclePlate { get; set; }

    public DateTime? OccupiedSinceUtc { get; set; }

    public Guid? CameraId { get; set; }

    public Building? Building { get; set; }

    public Camera? Camera { get; set; }
}
