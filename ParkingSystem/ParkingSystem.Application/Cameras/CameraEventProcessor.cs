using MediatR;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Cameras.Contracts;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Application.Cameras;

/// <summary>
/// Orchestrates the detection pipeline: normalise image → store → OCR → publish domain event.
/// Single-responsibility replacement for the duplicated logic in CameraHub and CamerasController.
/// </summary>
public sealed class CameraEventProcessor : ICameraEventProcessor
{
    private readonly ICameraService _cameraService;
    private readonly IOcrService _ocrService;
    private readonly IImageStorageService _imageStorage;
    private readonly IPublisher _publisher;
    private readonly ILogger<CameraEventProcessor> _logger;
    private readonly double _confidenceThreshold;

    public CameraEventProcessor(
        ICameraService cameraService,
        IOcrService ocrService,
        IImageStorageService imageStorage,
        IPublisher publisher,
        IConfiguration configuration,
        ILogger<CameraEventProcessor> logger)
    {
        _cameraService = cameraService;
        _ocrService = ocrService;
        _imageStorage = imageStorage;
        _publisher = publisher;
        _logger = logger;
        _confidenceThreshold = double.TryParse(configuration["Camera:OcrConfidenceThreshold"], out var ct) ? ct : 0.8;
    }

    public async Task<DetectionResult> ProcessEntryDetectionAsync(
        Guid cameraId, DetectionRequest request, CancellationToken ct)
    {
        return await ProcessDetectionCoreAsync(cameraId, request, isEntry: true, ct);
    }

    public async Task<DetectionResult> ProcessDepartureDetectionAsync(
        Guid cameraId, DetectionRequest request, CancellationToken ct)
    {
        return await ProcessDetectionCoreAsync(cameraId, request, isEntry: false, ct);
    }

    // -------------------------------------------------------------------------
    // Core pipeline
    // -------------------------------------------------------------------------

    private async Task<DetectionResult> ProcessDetectionCoreAsync(
        Guid cameraId, DetectionRequest request, bool isEntry, CancellationToken ct)
    {
        var correlationId = request.CorrelationId ?? Guid.NewGuid().ToString("N");
        var eventType = isEntry ? "Entry" : "Departure";

        _logger.LogInformation(
            "[{CorrelationId}] {EventType} detection started for Camera {CameraId}",
            correlationId, eventType, cameraId);

        // 1. Resolve camera
        var camera = await _cameraService.GetCameraByIdAsync(cameraId, ct);
        if (camera == null)
        {
            _logger.LogWarning("[{CorrelationId}] Camera {CameraId} not found.", correlationId, cameraId);
            return new DetectionResult(false, null, 0, null, $"Camera {cameraId} not found.", correlationId);
        }

        // 2. Normalise and store image
        string? storedImageUrl = null;
        OcrResult ocrResult;

        try
        {
            var (imageBytes, isUrl) = await NormaliseImageAsync(request);
            var folder = $"detections/{cameraId:N}";
            var fileName = $"{request.CapturedAtUtc:yyyyMMdd_HHmmss}_{correlationId}.jpg";

            if (isUrl)
            {
                storedImageUrl = await _imageStorage.StoreFromUrlAsync(request.ImagePayload, folder, fileName, ct);
            }
            else if (imageBytes != null)
            {
                storedImageUrl = await _imageStorage.StoreAsync(imageBytes, folder, fileName, ct);
            }

            // 3. Run OCR
            if (isUrl)
            {
                ocrResult = await _ocrService.ReadLicensePlateAsync(request.ImagePayload, ct);
            }
            else
            {
                ocrResult = await _ocrService.ReadLicensePlateAsync(imageBytes!, ct);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "[{CorrelationId}] Image processing/OCR failed for Camera {CameraId}.", correlationId, cameraId);
            await _cameraService.RecordDetectionAsync(cameraId, success: false, ct);

            await _publisher.Publish(new OcrFailed(
                cameraId,
                $"{eventType} processing error: {ex.Message}",
                storedImageUrl,
                request.CapturedAtUtc,
                DateTime.UtcNow), ct);

            return new DetectionResult(false, null, 0, storedImageUrl, ex.Message, correlationId);
        }

        // 4. Evaluate OCR result
        if (ocrResult.IsSuccess && ocrResult.Confidence >= _confidenceThreshold)
        {
            _logger.LogInformation(
                "[{CorrelationId}] OCR success: Plate={Plate}, Confidence={Confidence:P1}",
                correlationId, ocrResult.LicensePlate, ocrResult.Confidence);

            await _cameraService.RecordDetectionAsync(cameraId, success: true, ct);

            if (isEntry)
            {
                await _publisher.Publish(new VehicleDetected(
                    cameraId,
                    ocrResult.LicensePlate,
                    camera.SpaceId,
                    request.CapturedAtUtc,
                    storedImageUrl ?? request.ImagePayload,
                    DateTime.UtcNow), ct);
            }
            else
            {
                await _publisher.Publish(new VehicleDeparted(
                    cameraId,
                    ocrResult.LicensePlate,
                    camera.SpaceId,
                    request.CapturedAtUtc,
                    storedImageUrl ?? request.ImagePayload,
                    DateTime.UtcNow), ct);
            }

            return new DetectionResult(
                true, ocrResult.LicensePlate, ocrResult.Confidence,
                storedImageUrl, null, correlationId);
        }
        else
        {
            _logger.LogWarning(
                "[{CorrelationId}] OCR {Status}: Confidence={Confidence:P1}, Error={Error}",
                correlationId, ocrResult.IsSuccess ? "low-confidence" : "failed",
                ocrResult.Confidence, ocrResult.ErrorMessage);

            await _cameraService.RecordDetectionAsync(cameraId, success: false, ct);

            await _publisher.Publish(new OcrFailed(
                cameraId,
                $"{eventType} OCR: {ocrResult.ErrorMessage ?? "Low confidence"}",
                storedImageUrl,
                request.CapturedAtUtc,
                DateTime.UtcNow), ct);

            return new DetectionResult(
                false, ocrResult.LicensePlate, ocrResult.Confidence,
                storedImageUrl, ocrResult.ErrorMessage ?? "OCR confidence below threshold", correlationId);
        }
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private static Task<(byte[]? bytes, bool isUrl)> NormaliseImageAsync(DetectionRequest request)
    {
        if (string.Equals(request.ImageFormat, "url", StringComparison.OrdinalIgnoreCase) ||
            request.ImagePayload.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
            request.ImagePayload.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult<(byte[]?, bool)>((null, true));
        }

        try
        {
            var bytes = Convert.FromBase64String(request.ImagePayload);
            return Task.FromResult<(byte[]?, bool)>((bytes, false));
        }
        catch (FormatException)
        {
            // Treat as raw text (mock/test convenience)
            var bytes = System.Text.Encoding.UTF8.GetBytes(request.ImagePayload);
            return Task.FromResult<(byte[]?, bool)>((bytes, false));
        }
    }
}
