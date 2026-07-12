namespace ParkingSystem.Application.Cameras.Contracts;

/// <summary>
/// Aggregate camera health metrics for a building — used by the /cameras/health endpoint.
/// </summary>
public sealed record CameraHealthSummaryDto(
    Guid BuildingId,
    int TotalCameras,
    int OnlineCameras,
    int OfflineCameras,
    int CamerasWithHighFailureRate,
    DateTime? OldestHeartbeat,
    DateTime? NewestHeartbeat
);
