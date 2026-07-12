namespace ParkingSystem.Application.Common.Interfaces;

/// <summary>
/// Abstraction for storing detection images. Implementations can target
/// local disk, Azure Blob Storage, MinIO, S3, etc.
/// </summary>
public interface IImageStorageService
{
    /// <summary>
    /// Stores raw image bytes and returns the publicly accessible URL or relative path.
    /// </summary>
    Task<string> StoreAsync(byte[] imageBytes, string folder, string fileName, CancellationToken ct = default);

    /// <summary>
    /// Downloads an image from a source URL, stores it locally, and returns the storage path.
    /// </summary>
    Task<string> StoreFromUrlAsync(string sourceUrl, string folder, string fileName, CancellationToken ct = default);
}
