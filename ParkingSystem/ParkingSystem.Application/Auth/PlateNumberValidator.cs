using System.Text.RegularExpressions;

namespace ParkingSystem.Application.Auth;

/// <summary>
/// Validates license plate numbers in the format: {Code}|{Region}|{Plate}
/// Example: "2|AA|B01243"
/// - Code: 1-2 digits (district code)
/// - Region: 1-3 uppercase letters (regional indicator)
/// - Plate: 1-8 alphanumeric characters (the serial number)
/// </summary>
public static partial class PlateNumberValidator
{
    // Format: digits | uppercase-letters | alphanumeric
    [GeneratedRegex(@"^\d{1,2}\|[A-Z]{1,3}\|[A-Z0-9]{1,8}$", RegexOptions.None)]
    private static partial Regex PlateRegex();

    /// <summary>
    /// Returns true when <paramref name="plate"/> matches the canonical format.
    /// </summary>
    public static bool IsValid(string? plate)
    {
        if (string.IsNullOrWhiteSpace(plate))
            return false;

        return PlateRegex().IsMatch(plate.Trim().ToUpperInvariant());
    }

    /// <summary>
    /// Normalises the plate to its canonical uppercase, trimmed form.
    /// </summary>
    public static string Normalise(string plate) =>
        plate.Trim().ToUpperInvariant();
}
