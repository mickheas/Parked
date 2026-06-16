namespace ParkingSystem.Application.Cameras.Contracts;

public sealed record RegisterCameraRequest(
    Guid BuildingId,
    string Name,
    string IpAddress,
    string? WebSocketEndpoint,
    string? Configuration,
    Guid? SpaceId
);
