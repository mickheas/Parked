namespace ParkingSystem.Application.Auth.Contracts;

public sealed record RegisterOwnerRequest(
    string FullName,
    string Email,
    string Phone,
    /// <summary>OTP code the user received on their phone via SendOtpAsync.</summary>
    string OtpCode,
    string Password);
