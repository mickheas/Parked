using ParkingSystem.Application.Cameras.Contracts;

namespace ParkingSystem.Application.Cameras;

public interface ICameraService
{
    Task<CameraDto> RegisterCameraAsync(RegisterCameraRequest request, CancellationToken ct = default);
    Task<CameraDto> UpdateCameraStatusAsync(Guid id, bool isOnline, CancellationToken ct = default);
    Task<CameraDto> AssignCameraToSpaceAsync(Guid id, Guid? spaceId, CancellationToken ct = default);
    Task<IEnumerable<CameraDto>> GetBuildingCamerasAsync(Guid buildingId, CancellationToken ct = default);
    Task<CameraDto?> GetCameraByIdAsync(Guid id, CancellationToken ct = default);

    /// <summary>Records a detection result — resets or increments the failure counter and updates LastDetectionUtc.</summary>
    Task RecordDetectionAsync(Guid cameraId, bool success, CancellationToken ct = default);

    /// <summary>Returns aggregate camera health metrics for a building.</summary>
    Task<CameraHealthSummaryDto> GetCameraHealthSummaryAsync(Guid buildingId, CancellationToken ct = default);
}

