namespace ParkingSystem.Application.Auth;

public interface IOtpService
{
    Task SendOtpAsync(string phone, CancellationToken cancellationToken = default);
    Task<bool> VerifyOtpAsync(string phone, string otp, CancellationToken cancellationToken = default);
}
