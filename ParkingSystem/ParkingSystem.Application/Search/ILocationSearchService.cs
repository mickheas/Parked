using ParkingSystem.Application.Search.Contracts;

namespace ParkingSystem.Application.Search;

public interface ILocationSearchService
{
    Task<IEnumerable<NearbyBuildingDto>> FindNearbyParkingAsync(SearchRequest request, CancellationToken ct = default);
    Task<NearbyBuildingDto?> GetBestParkingSuggestionAsync(SearchRequest request, CancellationToken ct = default);
}
