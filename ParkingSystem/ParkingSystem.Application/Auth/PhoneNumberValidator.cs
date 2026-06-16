using System.Text.RegularExpressions;

namespace ParkingSystem.Application.Auth;

/// <summary>
/// Validates phone numbers in E.164 international format (e.g. +4799123456).
/// Accepts an optional leading +, followed by 7-15 digits.
/// </summary>
public static partial class PhoneNumberValidator
{
    [GeneratedRegex(@"^\+?[1-9]\d{6,14}$", RegexOptions.None)]
    private static partial Regex PhoneRegex();

    /// <summary>Returns true when <paramref name="phone"/> is a plausible E.164 number.</summary>
    public static bool IsValid(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
            return false;

        return PhoneRegex().IsMatch(phone.Trim());
    }
}
