using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Application.Sessions;
using ParkingSystem.Application.Vehicles;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Application.Events.EventHandlers;

/// <summary>
/// Automatically triggers a parking session when a vehicle is successfully detected by a camera.
/// </summary>
public sealed class VehicleDetectedHandler : INotificationHandler<VehicleDetected>
{
    private readonly IVehicleService _vehicleService;
    private readonly ISessionService _sessionService;
    private readonly IParkingDbContext _db;
    private readonly IPublisher _publisher;
    private readonly ILogger<VehicleDetectedHandler> _logger;

    public VehicleDetectedHandler(
        IVehicleService vehicleService,
        ISessionService sessionService,
        IParkingDbContext db,
        IPublisher publisher,
        ILogger<VehicleDetectedHandler> logger)
    {
        _vehicleService = vehicleService;
        _sessionService = sessionService;
        _db = db;
        _publisher = publisher;
        _logger = logger;
    }

    public async Task Handle(VehicleDetected notification, CancellationToken cancellationToken)
    {
        _logger.LogInformation("Processing vehicle entrance detection: {Plate} at Camera {CameraId}",
            notification.LicensePlate, notification.CameraId);

        // 1. Look up vehicle
        var vehicle = await _vehicleService.FindVehicleByPlateAsync(notification.LicensePlate, cancellationToken);
        if (vehicle == null)
        {
            _logger.LogWarning("Plate '{Plate}' is not registered in the system. Triggering OCR failure / manual guard review.",
                notification.LicensePlate);

            await _publisher.Publish(new OcrFailed(
                notification.CameraId,
                $"Unregistered plate detected: '{notification.LicensePlate}'. Guard assistance needed.",
                notification.ImageUrl,
                notification.DetectedAtUtc,
                DateTime.UtcNow
            ), cancellationToken);

            return;
        }

        // 2. Resolve space (handle gate-entry cameras with no designated SpaceId)
        Guid spaceId;
        if (notification.SpaceId.HasValue)
        {
            spaceId = notification.SpaceId.Value;
        }
        else
        {
            var camera = await _db.Cameras.FirstOrDefaultAsync(c => c.Id == notification.CameraId, cancellationToken);
            if (camera == null)
            {
                _logger.LogError("Camera {CameraId} not found when resolving space.", notification.CameraId);
                return;
            }

            var availableSpace = await _db.ParkingSpaces
                .FirstOrDefaultAsync(s => s.BuildingId == camera.BuildingId && !s.IsOccupied, cancellationToken);

            if (availableSpace == null)
            {
                _logger.LogWarning("No available parking spaces in Building {BuildingId} for Camera {CameraId}.",
                    camera.BuildingId, notification.CameraId);
                return;
            }

            spaceId = availableSpace.Id;
        }

        // 3. Prevent duplicate active sessions for this vehicle
        var activeSession = await _sessionService.FindActiveSessionByVehicleAsync(vehicle.Id, cancellationToken);
        if (activeSession != null)
        {
            _logger.LogWarning("Vehicle {Plate} already has an active session {SessionId}. Skipping new session start.",
                vehicle.LicensePlate, activeSession.Id);
            return;
        }

        // 4. Start the session
        await _sessionService.StartSessionAsync(
            vehicle.Id,
            spaceId,
            notification.DetectedAtUtc,
            notification.ImageUrl,
            cancellationToken);
    }
}
