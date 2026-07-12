using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Common.Interfaces;

namespace ParkingSystem.Infrastructure.Storage;

/// <summary>
/// Stores detection images on local disk under wwwroot/uploads.
/// Ready to be swapped for Azure Blob, MinIO, or S3 in production.
/// </summary>
public sealed class LocalDiskImageStorageService : IImageStorageService
{
    private readonly ILogger<LocalDiskImageStorageService> _logger;
    private readonly string _basePath;

    public LocalDiskImageStorageService(ILogger<LocalDiskImageStorageService> logger)
    {
        _logger = logger;
        // Store images under the application's wwwroot/uploads directory
        _basePath = Path.Combine(AppContext.BaseDirectory, "wwwroot", "uploads");
    }

    public async Task<string> StoreAsync(byte[] imageBytes, string folder, string fileName, CancellationToken ct)
    {
        var directory = Path.Combine(_basePath, folder);
        Directory.CreateDirectory(directory);

        var filePath = Path.Combine(directory, fileName);
        await File.WriteAllBytesAsync(filePath, imageBytes, ct);

        var relativePath = $"/uploads/{folder}/{fileName}";
        _logger.LogDebug("Image stored locally: {Path} ({Bytes} bytes)", relativePath, imageBytes.Length);

        return relativePath;
    }

    public async Task<string> StoreFromUrlAsync(string sourceUrl, string folder, string fileName, CancellationToken ct)
    {
        // For the local-disk implementation, we simply record the URL reference
        // rather than downloading remote images (avoids external HTTP calls).
        // A production Azure Blob / S3 implementation would download and re-upload.
        _logger.LogDebug("Image URL recorded (not downloaded): {Url}", sourceUrl);

        // Store a small metadata file referencing the original URL
        var directory = Path.Combine(_basePath, folder);
        Directory.CreateDirectory(directory);

        var metaPath = Path.Combine(directory, fileName + ".meta");
        await File.WriteAllTextAsync(metaPath, sourceUrl, ct);

        return sourceUrl; // Return original URL for now
    }
}
