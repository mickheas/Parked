using ParkingSystem.Application.Buildings.Contracts;

namespace ParkingSystem.Application.Buildings;

public interface IBuildingService
{
    Task<BuildingDto> CreateBuildingAsync(CreateBuildingRequest request, Guid ownerId, CancellationToken ct = default);
    Task<BuildingDto> UpdateBuildingAsync(Guid id, UpdateBuildingRequest request, Guid ownerId, CancellationToken ct = default);
    Task<bool> AddParkingSpacesAsync(Guid buildingId, AddSpacesRequest request, Guid ownerId, CancellationToken ct = default);
    Task<IEnumerable<BuildingDto>> GetBuildingsByOwnerAsync(Guid ownerId, CancellationToken ct = default);
    Task<IEnumerable<BuildingDto>> GetAllBuildingsAsync(CancellationToken ct = default);
    Task<IEnumerable<ParkingSpaceDto>> GetAvailableSpacesAsync(Guid buildingId, CancellationToken ct = default);
    Task<BuildingDto?> GetBuildingByIdAsync(Guid id, CancellationToken ct = default);
}
