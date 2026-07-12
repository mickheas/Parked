namespace ParkingSystem.Application.Cameras.Contracts;

/// <summary>
/// Result returned from the camera event processing pipeline after OCR + event publishing.
/// </summary>
public sealed record DetectionResult(
    bool Success,
    string? LicensePlate,
    double Confidence,
    string? ImageStorageUrl,
    string? ErrorMessage,
    string? CorrelationId
);
