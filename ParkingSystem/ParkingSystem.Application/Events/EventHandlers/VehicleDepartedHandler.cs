using MediatR;
using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Sessions;
using ParkingSystem.Application.Vehicles;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Application.Events.EventHandlers;

/// <summary>
/// Automatically ends a parking session and schedules/triggers billing when a vehicle departs.
/// </summary>
public sealed class VehicleDepartedHandler : INotificationHandler<VehicleDeparted>
{
    private readonly IVehicleService _vehicleService;
    private readonly ISessionService _sessionService;
    private readonly IPublisher _publisher;
    private readonly ILogger<VehicleDepartedHandler> _logger;

    public VehicleDepartedHandler(
        IVehicleService vehicleService,
        ISessionService sessionService,
        IPublisher publisher,
        ILogger<VehicleDepartedHandler> logger)
    {
        _vehicleService = vehicleService;
        _sessionService = sessionService;
        _publisher = publisher;
        _logger = logger;
    }

    public async Task Handle(VehicleDeparted notification, CancellationToken cancellationToken)
    {
        _logger.LogInformation("Processing vehicle departure detection: {Plate} at Camera {CameraId}",
            notification.LicensePlate, notification.CameraId);

        // 1. Look up vehicle
        var vehicle = await _vehicleService.FindVehicleByPlateAsync(notification.LicensePlate, cancellationToken);
        if (vehicle == null)
        {
            _logger.LogWarning("Unregistered vehicle '{Plate}' reported departure. Cannot end session automatically.",
                notification.LicensePlate);
            return;
        }

        // 2. Find the active session for this vehicle
        var activeSession = await _sessionService.FindActiveSessionByVehicleAsync(vehicle.Id, cancellationToken);
        if (activeSession == null)
        {
            _logger.LogWarning("No active parking session found for Vehicle {Plate} on departure.",
                vehicle.LicensePlate);
            return;
        }

        // 3. End the session (calculates cost and frees the space)
        var endedSession = await _sessionService.EndSessionAsync(
            activeSession.Id,
            notification.DepartedAtUtc,
            notification.ImageUrl,
            cancellationToken);

        // 4. Publish PaymentDue if there's a chargeable balance outstanding
        if (!endedSession.IsPaid && endedSession.TotalAmount > 0)
        {
            var dueDate = endedSession.ExitTimeUtc?.AddMinutes(5) ?? DateTime.UtcNow.AddMinutes(5);
            
            _logger.LogInformation("Publishing PaymentDue event for Session {SessionId}. Amount: {Amount} ETB, Due: {DueDate}",
                endedSession.Id, endedSession.TotalAmount, dueDate);

            await _publisher.Publish(new PaymentDue(
                endedSession.Id,
                endedSession.UserId,
                endedSession.TotalAmount,
                dueDate,
                DateTime.UtcNow
            ), cancellationToken);
        }
    }
}
