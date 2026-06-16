namespace ParkingSystem.Application.Common.Interfaces;

public sealed record OcrResult(
    bool IsSuccess,
    string LicensePlate,
    double Confidence,
    string? ErrorMessage
);
