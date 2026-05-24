namespace ParkingSystem.Application.Auth.Contracts;

public sealed record RegisterRequest(
    string FullName,
    string Email,
    string Phone,
    string Password,
    string VehiclePlateNumber);
