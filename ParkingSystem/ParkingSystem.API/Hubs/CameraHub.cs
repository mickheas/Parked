using Microsoft.AspNetCore.SignalR;
using ParkingSystem.Application.Cameras;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Events;
using MediatR;

namespace ParkingSystem.API.Hubs;

public sealed class CameraHub : Hub
{
    private readonly ICameraService _cameraService;
    private readonly IPublisher _publisher;
    private readonly IOcrService _ocrService;

    public CameraHub(ICameraService cameraService, IPublisher publisher, IOcrService ocrService)
    {
        _cameraService = cameraService;
        _publisher = publisher;
        _ocrService = ocrService;
    }

    public override async Task OnConnectedAsync()
    {
        var httpContext = Context.GetHttpContext();
        var cameraIdStr = httpContext?.Request.Query["cameraId"];
        
        if (Guid.TryParse(cameraIdStr, out var cameraId))
        {
            // Mark camera as online in database
            await _cameraService.UpdateCameraStatusAsync(cameraId, true);
            
            // Publish CameraHeartbeat event
            await _publisher.Publish(new CameraHeartbeat(
                cameraId,
                true,
                DateTime.UtcNow,
                DateTime.UtcNow
            ));
            
            // Store CameraId in context items
            Context.Items["CameraId"] = cameraId;
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (Context.Items.TryGetValue("CameraId", out var obj) && obj is Guid cameraId)
        {
            // Mark camera as offline in database
            await _cameraService.UpdateCameraStatusAsync(cameraId, false);
            
            // Publish CameraHeartbeat event
            await _publisher.Publish(new CameraHeartbeat(
                cameraId,
                false,
                DateTime.UtcNow,
                DateTime.UtcNow
            ));
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task SendHeartbeat()
    {
        if (Context.Items.TryGetValue("CameraId", out var obj) && obj is Guid cameraId)
        {
            await _cameraService.UpdateCameraStatusAsync(cameraId, true);
            
            await _publisher.Publish(new CameraHeartbeat(
                cameraId,
                true,
                DateTime.UtcNow,
                DateTime.UtcNow
            ));
        }
    }

    // Camera reports a vehicle detection with its base64 image or image URL
    public async Task ReportDetection(string base64ImageOrUrl)
    {
        if (!Context.Items.TryGetValue("CameraId", out var obj) || obj is not Guid cameraId)
        {
            throw new HubException("Camera is not registered in this connection session.");
        }

        var camera = await _cameraService.GetCameraByIdAsync(cameraId);
        if (camera == null)
        {
            throw new HubException("Camera not found in the database.");
        }

        // Call OCR Service
        OcrResult ocrResult;
        bool isUrl = base64ImageOrUrl.StartsWith("http://", StringComparison.OrdinalIgnoreCase) || 
                     base64ImageOrUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase);

        if (isUrl)
        {
            ocrResult = await _ocrService.ReadLicensePlateAsync(base64ImageOrUrl);
        }
        else
        {
            try
            {
                byte[] bytes = Convert.FromBase64String(base64ImageOrUrl);
                ocrResult = await _ocrService.ReadLicensePlateAsync(bytes);
            }
            catch
            {
                // If it is just a string representing a mock plate for test convenience
                byte[] bytes = System.Text.Encoding.UTF8.GetBytes(base64ImageOrUrl);
                ocrResult = await _ocrService.ReadLicensePlateAsync(bytes);
            }
        }

        if (ocrResult.IsSuccess && ocrResult.Confidence >= 0.8)
        {
            // Publish VehicleDetected event
            await _publisher.Publish(new VehicleDetected(
                cameraId,
                ocrResult.LicensePlate,
                camera.SpaceId,
                DateTime.UtcNow,
                isUrl ? base64ImageOrUrl : null,
                DateTime.UtcNow
            ));
        }
        else
        {
            // Publish OcrFailed event
            await _publisher.Publish(new OcrFailed(
                cameraId,
                ocrResult.ErrorMessage ?? "Low confidence",
                isUrl ? base64ImageOrUrl : null,
                DateTime.UtcNow,
                DateTime.UtcNow
            ));
        }
    }

    // Camera reports vehicle departure
    public async Task ReportDeparture(string base64ImageOrUrl)
    {
        if (!Context.Items.TryGetValue("CameraId", out var obj) || obj is not Guid cameraId)
        {
            throw new HubException("Camera is not registered in this connection session.");
        }

        var camera = await _cameraService.GetCameraByIdAsync(cameraId);
        if (camera == null)
        {
            throw new HubException("Camera not found in the database.");
        }

        // Call OCR Service
        OcrResult ocrResult;
        bool isUrl = base64ImageOrUrl.StartsWith("http://", StringComparison.OrdinalIgnoreCase) || 
                     base64ImageOrUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase);

        if (isUrl)
        {
            ocrResult = await _ocrService.ReadLicensePlateAsync(base64ImageOrUrl);
        }
        else
        {
            try
            {
                byte[] bytes = Convert.FromBase64String(base64ImageOrUrl);
                ocrResult = await _ocrService.ReadLicensePlateAsync(bytes);
            }
            catch
            {
                byte[] bytes = System.Text.Encoding.UTF8.GetBytes(base64ImageOrUrl);
                ocrResult = await _ocrService.ReadLicensePlateAsync(bytes);
            }
        }

        if (ocrResult.IsSuccess && ocrResult.Confidence >= 0.8)
        {
            // Publish VehicleDeparted event
            await _publisher.Publish(new VehicleDeparted(
                cameraId,
                ocrResult.LicensePlate,
                camera.SpaceId,
                DateTime.UtcNow,
                isUrl ? base64ImageOrUrl : null,
                DateTime.UtcNow
            ));
        }
        else
        {
            // Publish OcrFailed event
            await _publisher.Publish(new OcrFailed(
                cameraId,
                $"Departure OCR Failed: {ocrResult.ErrorMessage ?? "Low confidence"}",
                isUrl ? base64ImageOrUrl : null,
                DateTime.UtcNow,
                DateTime.UtcNow
            ));
        }
    }
}
