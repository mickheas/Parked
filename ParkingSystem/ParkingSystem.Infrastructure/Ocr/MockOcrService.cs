using ParkingSystem.Application.Common.Interfaces;

namespace ParkingSystem.Infrastructure.Ocr;

public sealed class MockOcrService : IOcrService
{
    public Task<OcrResult> ReadLicensePlateAsync(string imageUrl, CancellationToken ct = default)
    {
        // If image URL contains "fail", simulate OCR failure
        if (imageUrl.Contains("fail", StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult(new OcrResult(false, string.Empty, 0.4, "OCR engine confidence too low."));
        }
        
        // Extract plate from URL if formatted as plate_XX_YY_ZZZZZ (e.g., plate_2_AA_B12345.jpg)
        // Otherwise, return a default mock plate
        string plate = "2|AA|B01243";
        double confidence = 0.95;
        
        if (imageUrl.Contains("plate_", StringComparison.OrdinalIgnoreCase))
        {
            var parts = imageUrl.Split("plate_", StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length > 0)
            {
                var platePart = parts[parts.Length - 1].Split('.')[0]; // Remove extension
                plate = platePart.Replace('_', '|');
            }
        }

        return Task.FromResult(new OcrResult(true, plate, confidence, null));
    }

    public Task<OcrResult> ReadLicensePlateAsync(byte[] imageBytes, CancellationToken ct = default)
    {
        try
        {
            var text = System.Text.Encoding.UTF8.GetString(imageBytes);
            if (text.Contains("fail", StringComparison.OrdinalIgnoreCase))
            {
                return Task.FromResult(new OcrResult(false, string.Empty, 0.3, "OCR engine failed to parse image bytes."));
            }
            if (text.Contains("plate_", StringComparison.OrdinalIgnoreCase))
            {
                var parts = text.Split("plate_", StringSplitOptions.RemoveEmptyEntries);
                if (parts.Length > 0)
                {
                    var plate = parts[parts.Length - 1].Trim().Replace('_', '|');
                    return Task.FromResult(new OcrResult(true, plate, 0.98, null));
                }
            }
        }
        catch
        {
            // Fall back if bytes are not decodable text
        }

        return Task.FromResult(new OcrResult(true, "2|AA|B01243", 0.95, null));
    }
}
