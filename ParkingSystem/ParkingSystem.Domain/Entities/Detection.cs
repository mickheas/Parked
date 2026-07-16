using System;
using ParkingSystem.Domain.Common;

namespace ParkingSystem.Domain.Entities;

public sealed class Detection : Entity
{
    public Guid Id { get; set; }

    public Guid CameraId { get; set; }

    public string LicensePlate { get; set; } = default!;

    public DateTime Timestamp { get; set; }

    public string Type { get; set; } = default!; // "ENTRY" or "EXIT"

    public string? ResponseJson { get; set; }

    public Camera? Camera { get; set; }
}
