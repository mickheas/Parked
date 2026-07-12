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

    /// <summary>SHA256 hash of the API key assigned to this camera for authentication.</summary>
    public string? ApiKeyHash { get; set; }

    /// <summary>Consecutive OCR failures since last success. Reset on success.</summary>
    public int FailedDetections { get; set; }

    /// <summary>Timestamp of the most recent successful plate detection.</summary>
    public DateTime? LastDetectionUtc { get; set; }

    /// <summary>Camera firmware version reported via heartbeat.</summary>
    public string? FirmwareVersion { get; set; }

    public Building? Building { get; set; }

    public ParkingSpace? Space { get; set; }
}
