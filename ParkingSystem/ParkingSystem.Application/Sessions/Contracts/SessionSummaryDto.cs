namespace ParkingSystem.Application.Sessions.Contracts;

/// <summary>
/// Lightweight session DTO for list views (active sessions, history).
/// </summary>
public sealed record SessionSummaryDto(
    Guid Id,
    string VehiclePlate,
    string SpaceNumber,
    string BuildingName,
    DateTime EntryTimeUtc,
    DateTime? ExitTimeUtc,
    decimal TotalAmount,
    bool IsPaid
);
