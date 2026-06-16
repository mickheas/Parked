using System.Net.Http.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Application.Search.Contracts;
using ParkingSystem.Domain.ValueObjects;

namespace ParkingSystem.Application.Search;

public sealed class LocationSearchService : ILocationSearchService
{
    private readonly IParkingDbContext _context;
    private readonly HttpClient _httpClient;

    public LocationSearchService(IParkingDbContext context, HttpClient httpClient)
    {
        _context = context;
        _httpClient = httpClient;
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
        
        return nearby
            .Where(b => b.AvailableSpaces > 0)
            .OrderBy(b => b.DistanceKm)
            .FirstOrDefault();
    }

    public async Task<GeoLocation?> GeocodeAddressAsync(string address, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(address))
        {
            return null;
        }

        try
        {
            var url = $"https://nominatim.openstreetmap.org/search?q={Uri.EscapeDataString(address)}&format=json&limit=1";
            var response = await _httpClient.GetFromJsonAsync<List<NominatimResponse>>(url, ct);

            if (response != null && response.Count > 0)
            {
                var first = response[0];
                if (decimal.TryParse(first.Lat, System.Globalization.CultureInfo.InvariantCulture, out var lat) &&
                    decimal.TryParse(first.Lon, System.Globalization.CultureInfo.InvariantCulture, out var lon))
                {
                    return new GeoLocation(lat, lon);
                }
            }
        }
        catch
        {
            // Silent fallback / log error if logger was configured
        }

        return null;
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

    private class NominatimResponse
    {
        [JsonPropertyName("lat")]
        public string Lat { get; set; } = default!;

        [JsonPropertyName("lon")]
        public string Lon { get; set; } = default!;
    }
}
