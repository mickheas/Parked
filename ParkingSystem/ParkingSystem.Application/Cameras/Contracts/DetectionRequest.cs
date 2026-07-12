namespace ParkingSystem.Application.Cameras.Contracts;

/// <summary>
/// Strongly-typed payload sent by cameras when reporting a detection or departure.
/// Replaces the previous raw string parameter.
/// </summary>
public sealed record DetectionRequest(
    /// <summary>Base64-encoded image data or a publicly accessible URL.</summary>
    string ImagePayload,

    /// <summary>Indicates how ImagePayload should be interpreted: "base64" or "url".</summary>
    string ImageFormat,

    /// <summary>Timestamp captured on the camera device.</summary>
    DateTime CapturedAtUtc,

    /// <summary>Optional correlation identifier for end-to-end distributed tracing.</summary>
    string? CorrelationId
);
