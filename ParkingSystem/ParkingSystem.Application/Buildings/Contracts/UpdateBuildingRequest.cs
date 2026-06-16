namespace ParkingSystem.Application.Buildings.Contracts;

public sealed record UpdateBuildingRequest(string Name, string Address, decimal PricePerHour, string? ImageUrl);
