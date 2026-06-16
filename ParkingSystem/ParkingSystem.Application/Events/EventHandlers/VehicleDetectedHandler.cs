using MediatR;
using Microsoft.Extensions.Logging;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Application.Events.EventHandlers;

public sealed class VehicleDetectedHandler : INotificationHandler<VehicleDetected>
{
    private readonly ILogger<VehicleDetectedHandler> _logger;

    public VehicleDetectedHandler(ILogger<VehicleDetectedHandler> logger)
    {
        _logger = logger;
    }

    public Task Handle(VehicleDetected notification, CancellationToken cancellationToken)
    {
        _logger.LogInformation("Vehicle Detected - CameraId: {CameraId}, LicensePlate: {LicensePlate}, SpaceId: {SpaceId}, DetectedAt: {DetectedAt}",
            notification.CameraId, notification.LicensePlate, notification.SpaceId, notification.DetectedAtUtc);
        return Task.CompletedTask;
    }
}
