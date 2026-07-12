using ParkingSystem.Application.Sessions.Contracts;

namespace ParkingSystem.Application.Sessions;

/// <summary>
/// Manages the lifecycle of parking sessions: creation, termination, cost calculation, and queries.
/// </summary>
public interface ISessionService
{
    /// <summary>Creates a new parking session when a vehicle is detected entering.</summary>
    Task<SessionDto> StartSessionAsync(Guid vehicleId, Guid spaceId, DateTime entryTimeUtc, string? imageUrl, CancellationToken ct = default);

    /// <summary>Ends an active session, calculates cost, and frees the parking space.</summary>
    Task<SessionDto> EndSessionAsync(Guid sessionId, DateTime exitTimeUtc, string? imageUrl, CancellationToken ct = default);

    /// <summary>Finds an active (not yet ended) session for a given vehicle and space.</summary>
    Task<SessionDto?> FindActiveSessionAsync(Guid vehicleId, Guid spaceId, CancellationToken ct = default);

    /// <summary>Finds an active session by vehicle ID across all spaces.</summary>
    Task<SessionDto?> FindActiveSessionByVehicleAsync(Guid vehicleId, CancellationToken ct = default);

    /// <summary>Gets a single session by ID.</summary>
    Task<SessionDto?> GetSessionByIdAsync(Guid sessionId, CancellationToken ct = default);

    /// <summary>Returns all currently active sessions for a user.</summary>
    Task<IEnumerable<SessionDto>> GetActiveSessionsAsync(Guid userId, CancellationToken ct = default);

    /// <summary>Returns paginated session history for a user.</summary>
    Task<IEnumerable<SessionDto>> GetSessionHistoryAsync(Guid userId, int page, int pageSize, CancellationToken ct = default);
}
