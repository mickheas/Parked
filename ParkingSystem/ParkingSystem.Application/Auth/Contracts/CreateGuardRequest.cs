namespace ParkingSystem.Application.Auth.Contracts;

/// <summary>
/// Admin-only request to create a guard account. No OTP required — the admin
/// vouches for the guard's identity.
/// </summary>
public sealed record CreateGuardRequest(
    string FullName,
    string Email,
    string Phone,
    string Password);
