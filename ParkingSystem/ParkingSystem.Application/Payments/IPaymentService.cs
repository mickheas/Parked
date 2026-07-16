using ParkingSystem.Application.Payments.Models;

namespace ParkingSystem.Application.Payments;

/// <summary>
/// Abstraction for payment processing. In prototype mode, this is backed by
/// MockPaymentService which persists state to the database. In production,
/// swap for TeleBirrPaymentService or CbeBirrPaymentService.
/// </summary>
public interface IPaymentService
{
    /// <summary>
    /// Requests payment from a user for a completed parking session.
    /// Creates a PendingPayment record and optionally charges the user's wallet.
    /// </summary>
    Task<PaymentResult> RequestPaymentAsync(
        Guid userId,
        Guid sessionId,
        decimal amount,
        string description,
        CancellationToken ct = default);

    /// <summary>
    /// Checks the current status of a pending payment.
    /// </summary>
    Task<PaymentStatusResult> CheckStatusAsync(Guid paymentId, CancellationToken ct = default);

    /// <summary>
    /// Simulates user approving a payment push notification (e.g. TeleBirr confirmation).
    /// Deducts from wallet, creates Transaction, marks session paid.
    /// </summary>
    Task<PaymentResult> ApprovePaymentAsync(Guid paymentId, CancellationToken ct = default);

    /// <summary>
    /// Simulates user rejecting a payment push notification.
    /// Marks payment as overdue.
    /// </summary>
    Task<PaymentResult> RejectPaymentAsync(Guid paymentId, string? reason, CancellationToken ct = default);

    /// <summary>
    /// Returns all pending/overdue payments for a given user.
    /// </summary>
    Task<IEnumerable<PendingPaymentDto>> GetUserPendingPaymentsAsync(Guid userId, CancellationToken ct = default);
}
