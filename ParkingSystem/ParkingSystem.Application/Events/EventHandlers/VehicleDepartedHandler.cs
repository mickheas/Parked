using MediatR;
using Microsoft.Extensions.Logging;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Application.Events.EventHandlers;

public sealed class VehicleDepartedHandler : INotificationHandler<VehicleDeparted>
{
    private readonly ILogger<VehicleDepartedHandler> _logger;

    public VehicleDepartedHandler(ILogger<VehicleDepartedHandler> logger)
    {
        _logger = logger;
    }

    public Task Handle(VehicleDeparted notification, CancellationToken cancellationToken)
    {
        _logger.LogInformation("Vehicle Departed - CameraId: {CameraId}, LicensePlate: {LicensePlate}, SpaceId: {SpaceId}, DepartedAt: {DepartedAt}",
            notification.CameraId, notification.LicensePlate, notification.SpaceId, notification.DepartedAtUtc);
        return Task.CompletedTask;
    }
}
