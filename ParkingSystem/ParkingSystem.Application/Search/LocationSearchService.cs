using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Search.Contracts;
using ParkingSystem.Infrastructure.Persistence;

namespace ParkingSystem.Application.Search;

public sealed class LocationSearchService : ILocationSearchService
{
    private readonly ParkingDbContext _context;

    public LocationSearchService(ParkingDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<NearbyBuildingDto>> FindNearbyParkingAsync(SearchRequest request, CancellationToken ct = default)
    {
        var buildings = await _context.Buildings
            .Where(b => b.IsActive)
            .Include(b => b.ParkingSpaces)
            .ToListAsync(ct);

        var nearbyBuildings = buildings
            .Select(b => new
            {
                Building = b,
                Distance = CalculateDistance(
                    (double)request.Latitude, 
                    (double)request.Longitude, 
                    (double)b.Location.Latitude, 
                    (double)b.Location.Longitude),
                AvailableSpaces = b.ParkingSpaces.Count(s => !s.IsOccupied)
            })
            .Where(x => x.Distance <= request.RadiusInKm)
            .OrderBy(x => x.Distance)
            .Select(x => new NearbyBuildingDto(
                x.Building.Id,
                x.Building.Name,
                x.Building.Address,
                x.Building.Location.Latitude,
                x.Building.Location.Longitude,
                Math.Round(x.Distance, 2),
                x.AvailableSpaces,
                x.Building.PricePerHour,
                x.Building.ImageUrl
            ))
            .ToList();

        return nearbyBuildings;
    }

    public async Task<NearbyBuildingDto?> GetBestParkingSuggestionAsync(SearchRequest request, CancellationToken ct = default)
    {
        var nearby = await FindNearbyParkingAsync(request, ct);
        
        // Suggest the closest building that has at least one available space
        return nearby
            .Where(b => b.AvailableSpaces > 0)
            .OrderBy(b => b.DistanceKm)
            .FirstOrDefault();
    }
}
    private static double CalculateDistance(double lat1, double lon1, double lat2, double lon2)
    {
        const double R = 6371; // Earth radius in km
        var dLat = ToRadians(lat2 - lat1);
        var dLon = ToRadians(lon2 - lon1);
        
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
                
        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return R * c;
    }

    private static double ToRadians(double angle) => Math.PI * angle / 180.0;
}
