namespace ParkingSystem.Application.Search.Contracts;

public sealed record SearchRequest(decimal Latitude, decimal Longitude, double RadiusInKm = 5.0);

public sealed record NearbyBuildingDto(
    Guid Id,
    string Name,
    string Address,
    decimal Latitude,
    decimal Longitude,
    double DistanceKm,
    int AvailableSpaces,
    decimal PricePerHour,
    string? ImageUrl);
