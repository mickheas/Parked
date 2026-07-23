using System.Net.Http.Json;
using System.Text.Json;
using ParkingSystem.Application.Common.Interfaces;

namespace ParkingSystem.Infrastructure.Ocr;

public sealed class HttpOcrService : IOcrService
{
    private readonly HttpClient _httpClient;

    public HttpOcrService(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<OcrResult> ReadLicensePlateAsync(string imageUrl, CancellationToken ct = default)
    {
        try
        {
            var response = await _httpClient.PostAsJsonAsync("/ocr/url", new { image_url = imageUrl }, ct);
            response.EnsureSuccessStatusCode();

            var result = await response.Content.ReadFromJsonAsync<OcrResponseDto>(cancellationToken: ct);
            if (result == null)
            {
                return new OcrResult(false, string.Empty, 0.0, "Invalid response from LPR service.");
            }

            return new OcrResult(result.IsSuccess, result.LicensePlate, result.Confidence, result.ErrorMessage);
        }
        catch (Exception ex)
        {
            return new OcrResult(false, string.Empty, 0.0, $"LPR Service Connection Error: {ex.Message}");
        }
    }

    public async Task<OcrResult> ReadLicensePlateAsync(byte[] imageBytes, CancellationToken ct = default)
    {
        try
        {
            using var content = new MultipartFormDataContent();
            var byteContent = new ByteArrayContent(imageBytes);
            byteContent.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("image/jpeg");
            content.Add(byteContent, "file", "image.jpg");

            var response = await _httpClient.PostAsync("/ocr/bytes", content, ct);
            response.EnsureSuccessStatusCode();

            var result = await response.Content.ReadFromJsonAsync<OcrResponseDto>(cancellationToken: ct);
            if (result == null)
            {
                return new OcrResult(false, string.Empty, 0.0, "Invalid response from LPR service.");
            }

            return new OcrResult(result.IsSuccess, result.LicensePlate, result.Confidence, result.ErrorMessage);
        }
        catch (Exception ex)
        {
            return new OcrResult(false, string.Empty, 0.0, $"LPR Service Connection Error: {ex.Message}");
        }
    }

    private sealed class OcrResponseDto
    {
        public bool IsSuccess { get; set; }
        public string LicensePlate { get; set; } = string.Empty;
        public double Confidence { get; set; }
        public string? ErrorMessage { get; set; }
    }
}
