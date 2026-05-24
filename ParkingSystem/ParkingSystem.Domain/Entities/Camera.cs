using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Entities;

public sealed class Camera : Entity
{
    public Guid Id { get; set; }

    public Guid BuildingId { get; set; }

    public Guid? SpaceId { get; set; }

    public string Name { get; set; } = default!;

    public string IpAddress { get; set; } = default!;

    public string? WebSocketEndpoint { get; set; }

    public bool IsOnline { get; set; }

    public DateTime? LastHeartbeat { get; set; }

    public string? Configuration { get; set; } // JSON for OCR settings

    public Building? Building { get; set; }

    public ParkingSpace? Space { get; set; }
}
