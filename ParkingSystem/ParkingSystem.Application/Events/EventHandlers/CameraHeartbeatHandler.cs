using MediatR;
using Microsoft.Extensions.Logging;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Application.Events.EventHandlers;

public sealed class CameraHeartbeatHandler : INotificationHandler<CameraHeartbeat>
{
    private readonly ILogger<CameraHeartbeatHandler> _logger;

    public CameraHeartbeatHandler(ILogger<CameraHeartbeatHandler> logger)
    {
        _logger = logger;
    }

    public Task Handle(CameraHeartbeat notification, CancellationToken cancellationToken)
    {
        _logger.LogInformation("Camera Heartbeat - CameraId: {CameraId}, IsOnline: {IsOnline}, HeartbeatTime: {HeartbeatTime}",
            notification.CameraId, notification.IsOnline, notification.HeartbeatTime);
        return Task.CompletedTask;
    }
}
