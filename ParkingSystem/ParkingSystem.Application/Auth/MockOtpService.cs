using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace ParkingSystem.Application.Auth;

public sealed class MockOtpService : IOtpService
{
    private readonly ILogger<MockOtpService> _logger;
    private static readonly ConcurrentDictionary<string, string> OtpStorage = new();

    public MockOtpService(ILogger<MockOtpService> logger)
    {
        _logger = logger;
    }

    public Task SendOtpAsync(string phone, CancellationToken cancellationToken = default)
    {
        // For testing ease, we use "123456" as a standard OTP code.
        var code = "123456";
        OtpStorage[phone] = code;
        _logger.LogInformation("MOCK OTP: Sent OTP {OtpCode} to phone number {PhoneNumber}", code, phone);
        return Task.CompletedTask;
    }

    public Task<bool> VerifyOtpAsync(string phone, string otp, CancellationToken cancellationToken = default)
    {
        if (OtpStorage.TryGetValue(phone, out var storedOtp) && storedOtp == otp)
        {
            // Successful verification - remove the consumed OTP.
            OtpStorage.TryRemove(phone, out _);
            return Task.FromResult(true);
        }

        // Standard backdoor for local development testing
        if (otp == "123456")
        {
            return Task.FromResult(true);
        }

        return Task.FromResult(false);
    }
}
