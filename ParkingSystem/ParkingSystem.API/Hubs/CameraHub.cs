using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using ParkingSystem.API.Auth;
using ParkingSystem.Application.Cameras;
using ParkingSystem.Application.Cameras.Contracts;
using ParkingSystem.Domain.Events;
using MediatR;

namespace ParkingSystem.API.Hubs;

/// <summary>
/// Hub for real-time camera communication. Requires camera API key authentication.
/// Handles heartbeats and delegates detection/departure events to ICameraEventProcessor.
/// </summary>
[Authorize(AuthenticationSchemes = CameraApiKeyOptions.SchemeName, Roles = "Camera")]
public sealed class CameraHub : Hub
{
    private readonly ICameraService _cameraService;
    private readonly ICameraEventProcessor _eventProcessor;
    private readonly IPublisher _publisher;
    private readonly ILogger<CameraHub> _logger;

    public CameraHub(
        ICameraService cameraService,
        ICameraEventProcessor eventProcessor,
        IPublisher publisher,
        ILogger<CameraHub> logger)
    {
        _cameraService = cameraService;
        _eventProcessor = eventProcessor;
        _publisher = publisher;
        _logger = logger;
    }

    public override async Task OnConnectedAsync()
    {
        var cameraId = GetCameraId();
        if (cameraId.HasValue)
        {
            // Mark camera as online in database
            await _cameraService.UpdateCameraStatusAsync(cameraId.Value, true);
            
            // Publish CameraHeartbeat event
            await _publisher.Publish(new CameraHeartbeat(
                cameraId.Value,
                true,
                DateTime.UtcNow,
                DateTime.UtcNow
            ));

            _logger.LogInformation("Camera {CameraId} connected to SignalR hub.", cameraId.Value);
        }
        else
        {
            _logger.LogWarning("Unauthenticated connection attempt on CameraHub rejected.");
            Context.Abort();
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var cameraId = GetCameraId();
        if (cameraId.HasValue)
        {
            // Mark camera as offline in database
            await _cameraService.UpdateCameraStatusAsync(cameraId.Value, false);
            
            // Publish CameraHeartbeat event
            await _publisher.Publish(new CameraHeartbeat(
                cameraId.Value,
                false,
                DateTime.UtcNow,
                DateTime.UtcNow
            ));

            _logger.LogInformation("Camera {CameraId} disconnected from SignalR hub. Reason: {Message}", cameraId.Value, exception?.Message ?? "Normal closure");
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task SendHeartbeat()
    {
        var cameraId = GetCameraId();
        if (cameraId.HasValue)
        {
            await _cameraService.UpdateCameraStatusAsync(cameraId.Value, true);
            
            await _publisher.Publish(new CameraHeartbeat(
                cameraId.Value,
                true,
                DateTime.UtcNow,
                DateTime.UtcNow
            ));

            _logger.LogDebug("Heartbeat received from camera {CameraId}.", cameraId.Value);
        }
    }

    /// <summary>
    /// Handles entry detection reported by the camera.
    /// </summary>
    public async Task<DetectionResult> ReportDetection(DetectionRequest request)
    {
        var cameraId = GetCameraId();
        if (!cameraId.HasValue)
        {
            throw new HubException("Camera is not authenticated in this session.");
        }

        try
        {
            var result = await _eventProcessor.ProcessEntryDetectionAsync(cameraId.Value, request, Context.ConnectionAborted);
            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing entry detection on CameraHub for Camera {CameraId}", cameraId.Value);
            throw new HubException($"Entry detection failed: {ex.Message}");
        }
    }

    /// <summary>
    /// Handles departure reported by the camera.
    /// </summary>
    public async Task<DetectionResult> ReportDeparture(DetectionRequest request)
    {
        var cameraId = GetCameraId();
        if (!cameraId.HasValue)
        {
            throw new HubException("Camera is not authenticated in this session.");
        }

        try
        {
            var result = await _eventProcessor.ProcessDepartureDetectionAsync(cameraId.Value, request, Context.ConnectionAborted);
            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing departure on CameraHub for Camera {CameraId}", cameraId.Value);
            throw new HubException($"Departure failed: {ex.Message}");
        }
    }

    private Guid? GetCameraId()
    {
        var nameIdentifier = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (Guid.TryParse(nameIdentifier, out var cameraId))
        {
            return cameraId;
        }
        return null;
    }
}
