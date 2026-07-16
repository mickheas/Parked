namespace ParkingSystem.Application.Buildings.Contracts;

public sealed record CreateBuildingRequest(
    string Name,
    string Address,
    decimal? PricePerHour,
    string? ImageUrl,
    decimal? Latitude = null,
    decimal? Longitude = null
);
