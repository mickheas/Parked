namespace ParkingSystem.Application.Common.Interfaces;

public interface IOcrService
{
    Task<OcrResult> ReadLicensePlateAsync(string imageUrl, CancellationToken ct = default);
    Task<OcrResult> ReadLicensePlateAsync(byte[] imageBytes, CancellationToken ct = default);
}
