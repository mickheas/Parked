namespace ParkingSystem.Application.Sessions;

/// <summary>
/// Calculates parking fees using 30-minute billing blocks.
/// </summary>
public sealed class PricingCalculator : IPricingCalculator
{
    /// <inheritdoc />
    public decimal Calculate(DateTime billingStart, DateTime billingEnd, decimal pricePerHour)
    {
        var duration = billingEnd - billingStart;

        if (duration.TotalMinutes <= 0)
            return 0m;

        // Round up to the nearest 30-minute block
        var halfHourBlocks = (int)Math.Ceiling(duration.TotalMinutes / 30.0);
        var ratePerBlock = pricePerHour / 2m;

        return halfHourBlocks * ratePerBlock;
    }
}
