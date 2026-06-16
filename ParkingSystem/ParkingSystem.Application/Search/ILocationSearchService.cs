using ParkingSystem.Application.Search.Contracts;
using ParkingSystem.Domain.ValueObjects;

namespace ParkingSystem.Application.Search;

public interface ILocationSearchService
{
    Task<IEnumerable<NearbyBuildingDto>> FindNearbyParkingAsync(SearchRequest request, CancellationToken ct = default);
    Task<NearbyBuildingDto?> GetBestParkingSuggestionAsync(SearchRequest request, CancellationToken ct = default);
    Task<GeoLocation?> GeocodeAddressAsync(string address, CancellationToken ct = default);
}
