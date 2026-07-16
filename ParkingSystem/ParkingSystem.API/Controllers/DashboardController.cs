using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Enums;
using System.Security.Claims;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,BuildingOwner")]
[Produces("application/json")]
public sealed class DashboardController : ControllerBase
{
    private readonly IParkingDbContext _db;

    public DashboardController(IParkingDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Gets metrics, occupancy rates, revenue, and camera health summaries for the dashboard.
    /// Filters data by OwnerId if the user is a BuildingOwner.
    /// </summary>
    [HttpGet("metrics")]
    [ProducesResponseType(typeof(DashboardMetricsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMetrics(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var isAdmin = User.IsInRole("Admin");

        // Filter buildings by owner if not Admin
        var buildingsQuery = _db.Buildings.AsQueryable();
        if (!isAdmin)
        {
            buildingsQuery = buildingsQuery.Where(b => b.OwnerId == userId);
        }

        var buildings = await buildingsQuery.ToListAsync(ct);
        var buildingIds = buildings.Select(b => b.Id).ToList();

        // 1. Core Counts
        var totalBuildings = buildings.Count;
        var totalSpaces = await _db.ParkingSpaces.CountAsync(s => buildingIds.Contains(s.BuildingId), ct);
        var occupiedSpaces = await _db.ParkingSpaces.CountAsync(s => buildingIds.Contains(s.BuildingId) && s.IsOccupied, ct);
        var availableSpaces = totalSpaces - occupiedSpaces;

        // 2. Sessions Counts
        var activeSessions = await _db.ParkingSessions.CountAsync(s => buildingIds.Contains(s.Space!.BuildingId) && s.ExitTimeUtc == null, ct);
        var completedSessions = await _db.ParkingSessions.CountAsync(s => buildingIds.Contains(s.Space!.BuildingId) && s.ExitTimeUtc != null, ct);

        // 3. Financial Metrics
        var totalRevenueList = await _db.Transactions
            .Where(t => t.Status == PaymentStatus.Completed && t.SessionId != null && buildingIds.Contains(t.Session!.Space!.BuildingId))
            .Select(t => t.Amount)
            .ToListAsync(ct);
        var totalRevenue = totalRevenueList.Sum();

        var pendingRevenueList = await _db.PendingPayments
            .Where(p => p.Status != PaymentStatus.Completed && buildingIds.Contains(p.Session!.Space!.BuildingId))
            .Select(p => p.Amount)
            .ToListAsync(ct);
        var pendingRevenue = pendingRevenueList.Sum();

        // 4. Cameras status
        var onlineCameras = await _db.Cameras.CountAsync(c => buildingIds.Contains(c.BuildingId) && c.IsOnline, ct);
        var totalCameras = await _db.Cameras.CountAsync(c => buildingIds.Contains(c.BuildingId), ct);

        // 5. Building occupancy lists
        var buildingDetails = new List<BuildingOccupancyDetail>();
        foreach (var b in buildings)
        {
            var bSpaces = await _db.ParkingSpaces.CountAsync(s => s.BuildingId == b.Id, ct);
            var bOccupied = await _db.ParkingSpaces.CountAsync(s => s.BuildingId == b.Id && s.IsOccupied, ct);
            var bRevenueList = await _db.Transactions
                .Where(t => t.Status == PaymentStatus.Completed && t.SessionId != null && t.Session!.Space!.BuildingId == b.Id)
                .Select(t => t.Amount)
                .ToListAsync(ct);
            var bRevenue = bRevenueList.Sum();

            buildingDetails.Add(new BuildingOccupancyDetail(
                b.Id,
                b.Name,
                b.PricePerHour,
                bSpaces,
                bOccupied,
                bSpaces - bOccupied,
                bRevenue
            ));
        }

        // 6. Recent sessions activity
        var recentSessions = await _db.ParkingSessions
            .Include(s => s.Vehicle)
            .Include(s => s.Space)
                .ThenInclude(sp => sp!.Building)
            .Where(s => buildingIds.Contains(s.Space!.BuildingId))
            .OrderByDescending(s => s.EntryTimeUtc)
            .Take(5)
            .Select(s => new RecentSessionDto(
                s.Id,
                s.Vehicle!.LicensePlate,
                s.Space!.Building!.Name,
                s.Space.SpaceNumber,
                s.EntryTimeUtc,
                s.ExitTimeUtc,
                s.TotalAmount,
                s.IsPaid
            ))
            .ToListAsync(ct);

        // 7. Recent System Audit Logs (MediatR style events)
        var recentLogs = new List<SystemAuditLogDto>();
        
        // Add transaction audits
        var recentTxns = await _db.Transactions
            .Include(t => t.Session)
                .ThenInclude(s => s!.Vehicle)
            .Where(t => buildingIds.Contains(t.Session!.Space!.BuildingId))
            .OrderByDescending(t => t.DateUtc)
            .Take(5)
            .ToListAsync(ct);

        foreach (var txn in recentTxns)
        {
            recentLogs.Add(new SystemAuditLogDto(
                txn.DateUtc,
                "PAYMENT",
                $"Payment of {txn.Amount} ETB completed via {txn.PaymentMethod} for plate {txn.Session?.Vehicle?.LicensePlate ?? "N/A"}. Ref: {txn.PaymentReference}"
            ));
        }

        // Add OCR / Entrance audits
        var recentEntrances = await _db.ParkingSessions
            .Include(s => s.Vehicle)
            .Include(s => s.Space)
                .ThenInclude(sp => sp!.Building)
            .Where(s => buildingIds.Contains(s.Space!.BuildingId))
            .OrderByDescending(s => s.EntryTimeUtc)
            .Take(5)
            .ToListAsync(ct);

        foreach (var entry in recentEntrances)
        {
            recentLogs.Add(new SystemAuditLogDto(
                entry.EntryTimeUtc,
                "ENTRY",
                $"Vehicle {entry.Vehicle?.LicensePlate} entered space {entry.Space?.SpaceNumber} at {entry.Space?.Building?.Name}."
            ));

            if (entry.ExitTimeUtc.HasValue)
            {
                recentLogs.Add(new SystemAuditLogDto(
                    entry.ExitTimeUtc.Value,
                    "EXIT",
                    $"Vehicle {entry.Vehicle?.LicensePlate} departed space {entry.Space?.SpaceNumber} at {entry.Space?.Building?.Name}. Cost: {entry.TotalAmount} ETB."
                ));
            }
        }

        // Order audit logs descending by timestamp
        var sortedLogs = recentLogs.OrderByDescending(l => l.Timestamp).Take(8).ToList();

        var metrics = new DashboardMetricsDto(
            totalBuildings,
            totalSpaces,
            occupiedSpaces,
            availableSpaces,
            activeSessions,
            completedSessions,
            totalRevenue,
            pendingRevenue,
            onlineCameras,
            totalCameras,
            buildingDetails,
            recentSessions,
            sortedLogs
        );

        return Ok(metrics);
    }

    private Guid GetCurrentUserId()
    {
        var idStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(idStr, out var userId))
        {
            throw new InvalidOperationException("User is not authenticated or user ID is invalid.");
        }
        return userId;
    }
}

public sealed record DashboardMetricsDto(
    int TotalBuildings,
    int TotalSpaces,
    int OccupiedSpaces,
    int AvailableSpaces,
    int ActiveSessions,
    int CompletedSessions,
    decimal TotalRevenue,
    decimal PendingRevenue,
    int OnlineCameras,
    int TotalCameras,
    IEnumerable<BuildingOccupancyDetail> Buildings,
    IEnumerable<RecentSessionDto> RecentSessions,
    IEnumerable<SystemAuditLogDto> RecentLogs
);

public sealed record BuildingOccupancyDetail(
    Guid Id,
    string Name,
    decimal PricePerHour,
    int TotalSpaces,
    int OccupiedSpaces,
    int AvailableSpaces,
    decimal RevenueCollected
);

public sealed record RecentSessionDto(
    Guid Id,
    string VehiclePlate,
    string BuildingName,
    string SpaceNumber,
    DateTime EntryTimeUtc,
    DateTime? ExitTimeUtc,
    decimal Cost,
    bool IsPaid
);

public sealed record SystemAuditLogDto(
    DateTime Timestamp,
    string EventType,
    string Message
);
