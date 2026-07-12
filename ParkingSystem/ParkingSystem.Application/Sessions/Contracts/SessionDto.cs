namespace ParkingSystem.Application.Sessions.Contracts;

/// <summary>
/// Full session detail DTO including building context and pricing.
/// </summary>
public sealed record SessionDto(
    Guid Id,
    Guid UserId,
    Guid VehicleId,
    string VehiclePlate,
    Guid SpaceId,
    string SpaceNumber,
    string BuildingName,
    DateTime EntryTimeUtc,
    DateTime BillingStartTimeUtc,
    DateTime? ExitTimeUtc,
    DateTime? BillingEndTimeUtc,
    decimal TotalAmount,
    bool IsPaid,
    decimal PricePerHour,
    string? EntryImageUrl,
    string? ExitImageUrl
);
