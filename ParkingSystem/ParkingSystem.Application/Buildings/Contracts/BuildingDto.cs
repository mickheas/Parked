namespace ParkingSystem.Application.Buildings.Contracts;

public sealed record BuildingDto(
    Guid Id,
    string Name,
    string Address,
    decimal Latitude,
    decimal Longitude,
    int TotalSpaces,
    int AvailableSpaces,
    decimal PricePerHour,
    string? ImageUrl,
    Guid OwnerId);
