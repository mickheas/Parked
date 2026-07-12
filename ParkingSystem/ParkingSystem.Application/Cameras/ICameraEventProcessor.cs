using ParkingSystem.Application.Cameras.Contracts;

namespace ParkingSystem.Application.Cameras;

/// <summary>
/// Orchestrates the camera detection pipeline: image storage → OCR → event publishing.
/// Extracted from CameraHub and CamerasController to eliminate code duplication
/// and establish a single point of responsibility for detection processing.
/// </summary>
public interface ICameraEventProcessor
{
    /// <summary>
    /// Processes an entry detection: stores image, runs OCR, publishes VehicleDetected or OcrFailed.
    /// </summary>
    Task<DetectionResult> ProcessEntryDetectionAsync(Guid cameraId, DetectionRequest request, CancellationToken ct = default);

    /// <summary>
    /// Processes a departure detection: stores image, runs OCR, publishes VehicleDeparted or OcrFailed.
    /// </summary>
    Task<DetectionResult> ProcessDepartureDetectionAsync(Guid cameraId, DetectionRequest request, CancellationToken ct = default);
}
