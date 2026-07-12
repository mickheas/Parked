namespace ParkingSystem.Application.Sessions;

/// <summary>
/// Calculates parking fees based on building-specific rates and the global grace period.
/// </summary>
public interface IPricingCalculator
{
    /// <summary>
    /// Calculates the total cost for a parking session.
    /// Uses 30-minute billing blocks, rounded up, at the building's configured rate.
    /// </summary>
    /// <param name="billingStart">Start of chargeable period (entry + grace period).</param>
    /// <param name="billingEnd">End of chargeable period (exit time).</param>
    /// <param name="pricePerHour">Building-specific hourly rate.</param>
    /// <returns>Total cost in ETB.</returns>
    decimal Calculate(DateTime billingStart, DateTime billingEnd, decimal pricePerHour);
}
