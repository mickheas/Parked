using ParkingSystem.Application.Cameras.Contracts;

namespace ParkingSystem.Application.Cameras;

public interface ICameraService
{
    Task<CameraDto> RegisterCameraAsync(RegisterCameraRequest request, CancellationToken ct = default);
    Task<CameraDto> UpdateCameraStatusAsync(Guid id, bool isOnline, CancellationToken ct = default);
    Task<CameraDto> AssignCameraToSpaceAsync(Guid id, Guid? spaceId, CancellationToken ct = default);
    Task<IEnumerable<CameraDto>> GetBuildingCamerasAsync(Guid buildingId, CancellationToken ct = default);
    Task<CameraDto?> GetCameraByIdAsync(Guid id, CancellationToken ct = default);
}
