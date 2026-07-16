using System;

namespace ParkingSystem.Application.Cameras.Contracts;

public sealed record PutDetectionRequest(
    Guid CameraId,
    string Plate,
    DateTime Timestamp,
    string Type // "ENTRY" or "EXIT"
);
