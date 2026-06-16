using MediatR;
using Microsoft.Extensions.Logging;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Application.Events.EventHandlers;

public sealed class OcrFailedHandler : INotificationHandler<OcrFailed>
{
    private readonly ILogger<OcrFailedHandler> _logger;

    public OcrFailedHandler(ILogger<OcrFailedHandler> logger)
    {
        _logger = logger;
    }

    public Task Handle(OcrFailed notification, CancellationToken cancellationToken)
    {
        _logger.LogWarning("OCR Failed - CameraId: {CameraId}, Reason: {Reason}, FailedAt: {FailedAt}",
            notification.CameraId, notification.Reason, notification.FailedAtUtc);
        return Task.CompletedTask;
    }
}
