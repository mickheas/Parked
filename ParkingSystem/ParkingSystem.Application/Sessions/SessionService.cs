using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Application.Sessions.Contracts;
using ParkingSystem.Domain.Entities;

namespace ParkingSystem.Application.Sessions;

/// <summary>
/// Manages parking session lifecycle: start → end → cost calculation.
/// </summary>
public sealed class SessionService : ISessionService
{
    private readonly IParkingDbContext _db;
    private readonly IPricingCalculator _pricing;
    private readonly ILogger<SessionService> _logger;
    private readonly int _gracePeriodMinutes;

    public SessionService(
        IParkingDbContext db,
        IPricingCalculator pricing,
        IConfiguration configuration,
        ILogger<SessionService> logger)
    {
        _db = db;
        _pricing = pricing;
        _logger = logger;
        _gracePeriodMinutes = int.TryParse(configuration["Parking:GracePeriodMinutes"], out var gp) ? gp : 5;
    }

    // -------------------------------------------------------------------------
    // Start Session
    // -------------------------------------------------------------------------

    public async Task<SessionDto> StartSessionAsync(
        Guid vehicleId, Guid spaceId, DateTime entryTimeUtc, string? imageUrl, CancellationToken ct)
    {
        // 1. Load the vehicle and verify it exists
        var vehicle = await _db.Vehicles.FirstOrDefaultAsync(v => v.Id == vehicleId, ct)
            ?? throw new KeyNotFoundException($"Vehicle with ID {vehicleId} not found.");

        // 2. Load the parking space with its building
        var space = await _db.ParkingSpaces
            .Include(s => s.Building)
            .FirstOrDefaultAsync(s => s.Id == spaceId, ct)
            ?? throw new KeyNotFoundException($"Parking space with ID {spaceId} not found.");

        // 3. Guard: space must not already be occupied
        if (space.IsOccupied)
        {
            _logger.LogWarning(
                "Space {SpaceId} ({SpaceNumber}) is already occupied by {Plate}. Auto-closing stale session.",
                spaceId, space.SpaceNumber, space.CurrentVehiclePlate);

            // Auto-end the stale session if one exists
            var staleSession = await _db.ParkingSessions
                .FirstOrDefaultAsync(s => s.SpaceId == spaceId && s.ExitTimeUtc == null, ct);

            if (staleSession != null)
            {
                staleSession.ExitTimeUtc = entryTimeUtc;
                staleSession.BillingEndTimeUtc = entryTimeUtc;

                var building = space.Building!;
                var staleDuration = entryTimeUtc - staleSession.EntryTimeUtc;
                if (staleDuration.TotalMinutes <= _gracePeriodMinutes)
                {
                    staleSession.TotalAmount = 0m;
                    staleSession.IsPaid = true;
                }
                else
                {
                    staleSession.TotalAmount = _pricing.Calculate(
                        staleSession.BillingStartTimeUtc, entryTimeUtc, building.PricePerHour);
                }
            }
        }

        // 4. Create the session
        var session = new ParkingSession
        {
            Id = Guid.NewGuid(),
            UserId = vehicle.UserId,
            VehicleId = vehicleId,
            SpaceId = spaceId,
            EntryTimeUtc = entryTimeUtc,
            BillingStartTimeUtc = entryTimeUtc.AddMinutes(_gracePeriodMinutes),
            TotalAmount = 0m,
            IsPaid = false,
            EntryImageUrl = imageUrl
        };

        _db.ParkingSessions.Add(session);
        session.MarkStarted();

        // 5. Mark space as occupied
        space.IsOccupied = true;
        space.CurrentVehiclePlate = vehicle.LicensePlate;
        space.OccupiedSinceUtc = entryTimeUtc;

        await _db.SaveChangesAsync(ct);

        _logger.LogInformation(
            "Session {SessionId} started: Vehicle {VehicleId} ({Plate}) in Space {SpaceNumber}, Building {Building}",
            session.Id, vehicleId, vehicle.LicensePlate, space.SpaceNumber, space.Building?.Name);

        return MapToDto(session, vehicle, space, space.Building!);
    }

    // -------------------------------------------------------------------------
    // End Session
    // -------------------------------------------------------------------------

    public async Task<SessionDto> EndSessionAsync(
        Guid sessionId, DateTime exitTimeUtc, string? imageUrl, CancellationToken ct)
    {
        var session = await _db.ParkingSessions
            .Include(s => s.Vehicle)
            .Include(s => s.Space)
                .ThenInclude(s => s!.Building)
            .FirstOrDefaultAsync(s => s.Id == sessionId, ct)
            ?? throw new KeyNotFoundException($"Session with ID {sessionId} not found.");

        if (session.ExitTimeUtc.HasValue)
            throw new InvalidOperationException($"Session {sessionId} has already ended.");

        var space = session.Space!;
        var building = space.Building!;
        var vehicle = session.Vehicle!;

        // 1. Set exit timestamps
        session.ExitTimeUtc = exitTimeUtc;
        session.ExitImageUrl = imageUrl;

        // 2. Calculate cost
        var totalDuration = exitTimeUtc - session.EntryTimeUtc;

        if (totalDuration.TotalMinutes <= _gracePeriodMinutes)
        {
            // Within grace period — free
            session.BillingEndTimeUtc = null;
            session.TotalAmount = 0m;
            session.IsPaid = true;

            _logger.LogInformation(
                "Session {SessionId} ended within grace period ({Minutes:F1} min). No charge.",
                sessionId, totalDuration.TotalMinutes);
        }
        else
        {
            session.BillingEndTimeUtc = exitTimeUtc;
            session.TotalAmount = _pricing.Calculate(
                session.BillingStartTimeUtc, exitTimeUtc, building.PricePerHour);

            // Set payment due date: exit + 5 minutes
            session.PaymentDueDate = exitTimeUtc.AddMinutes(5);

            _logger.LogInformation(
                "Session {SessionId} ended. Duration: {Minutes:F1} min, Amount: {Amount} ETB",
                sessionId, totalDuration.TotalMinutes, session.TotalAmount);
        }

        // 3. Free the parking space
        space.IsOccupied = false;
        space.CurrentVehiclePlate = null;
        space.OccupiedSinceUtc = null;

        // 4. Raise domain event
        session.MarkEnded(exitTimeUtc);

        await _db.SaveChangesAsync(ct);

        return MapToDto(session, vehicle, space, building);
    }

    // -------------------------------------------------------------------------
    // Queries
    // -------------------------------------------------------------------------

    public async Task<SessionDto?> FindActiveSessionAsync(Guid vehicleId, Guid spaceId, CancellationToken ct)
    {
        var session = await _db.ParkingSessions
            .Include(s => s.Vehicle)
            .Include(s => s.Space)
                .ThenInclude(s => s!.Building)
            .FirstOrDefaultAsync(s => s.VehicleId == vehicleId && s.SpaceId == spaceId && s.ExitTimeUtc == null, ct);

        return session == null ? null : MapToDto(session, session.Vehicle!, session.Space!, session.Space!.Building!);
    }

    public async Task<SessionDto?> FindActiveSessionByVehicleAsync(Guid vehicleId, CancellationToken ct)
    {
        var session = await _db.ParkingSessions
            .Include(s => s.Vehicle)
            .Include(s => s.Space)
                .ThenInclude(s => s!.Building)
            .FirstOrDefaultAsync(s => s.VehicleId == vehicleId && s.ExitTimeUtc == null, ct);

        return session == null ? null : MapToDto(session, session.Vehicle!, session.Space!, session.Space!.Building!);
    }

    public async Task<SessionDto?> GetSessionByIdAsync(Guid sessionId, CancellationToken ct)
    {
        var session = await _db.ParkingSessions
            .Include(s => s.Vehicle)
            .Include(s => s.Space)
                .ThenInclude(s => s!.Building)
            .FirstOrDefaultAsync(s => s.Id == sessionId, ct);

        return session == null ? null : MapToDto(session, session.Vehicle!, session.Space!, session.Space!.Building!);
    }

    public async Task<IEnumerable<SessionDto>> GetActiveSessionsAsync(Guid userId, CancellationToken ct)
    {
        // 1. Get owned vehicles
        var ownedVehicles = await _db.Vehicles
            .Where(v => v.UserId == userId && v.IsActive)
            .Select(v => v.Id)
            .ToListAsync(ct);

        // 2. Get associated vehicles
        var associatedVehicles = await _db.VehicleDrivers
            .Where(vd => vd.DriverId == userId && vd.Vehicle!.IsActive)
            .Select(vd => vd.VehicleId)
            .ToListAsync(ct);

        var allVehicleIds = ownedVehicles.Union(associatedVehicles).Distinct().ToList();

        var sessions = await _db.ParkingSessions
            .Include(s => s.Vehicle)
            .Include(s => s.Space)
                .ThenInclude(s => s!.Building)
            .Where(s => allVehicleIds.Contains(s.VehicleId) && s.ExitTimeUtc == null)
            .OrderByDescending(s => s.EntryTimeUtc)
            .ToListAsync(ct);

        return sessions.Select(s => MapToDto(s, s.Vehicle!, s.Space!, s.Space!.Building!));
    }

    public async Task<IEnumerable<SessionDto>> GetSessionHistoryAsync(Guid userId, int page, int pageSize, CancellationToken ct)
    {
        // 1. Get owned vehicles
        var ownedVehicles = await _db.Vehicles
            .Where(v => v.UserId == userId && v.IsActive)
            .Select(v => v.Id)
            .ToListAsync(ct);

        // 2. Get associated vehicles
        var associatedVehicles = await _db.VehicleDrivers
            .Where(vd => vd.DriverId == userId && vd.Vehicle!.IsActive)
            .Select(vd => vd.VehicleId)
            .ToListAsync(ct);

        var allVehicleIds = ownedVehicles.Union(associatedVehicles).Distinct().ToList();

        var sessions = await _db.ParkingSessions
            .Include(s => s.Vehicle)
            .Include(s => s.Space)
                .ThenInclude(s => s!.Building)
            .Where(s => allVehicleIds.Contains(s.VehicleId) && s.ExitTimeUtc != null)
            .OrderByDescending(s => s.ExitTimeUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return sessions.Select(s => MapToDto(s, s.Vehicle!, s.Space!, s.Space!.Building!));
    }

    // -------------------------------------------------------------------------
    // Mapping
    // -------------------------------------------------------------------------

    private static SessionDto MapToDto(ParkingSession s, Vehicle v, ParkingSpace sp, Building b)
    {
        return new SessionDto(
            s.Id,
            s.UserId,
            s.VehicleId,
            v.LicensePlate,
            s.SpaceId,
            sp.SpaceNumber,
            b.Name,
            s.EntryTimeUtc,
            s.BillingStartTimeUtc,
            s.ExitTimeUtc,
            s.BillingEndTimeUtc,
            s.TotalAmount,
            s.IsPaid,
            b.PricePerHour,
            s.EntryImageUrl,
            s.ExitImageUrl
        );
    }
}
