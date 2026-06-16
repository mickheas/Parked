namespace ParkingSystem.Application.Cameras.Contracts;

public sealed record CameraDto(
    Guid Id,
    Guid BuildingId,
    Guid? SpaceId,
    string Name,
    string IpAddress,
    string? WebSocketEndpoint,
    bool IsOnline,
    DateTime? LastHeartbeat,
    string? Configuration
);
