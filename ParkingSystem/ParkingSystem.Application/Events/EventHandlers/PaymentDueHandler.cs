using MediatR;
using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Payments;
using ParkingSystem.Domain.Events;

namespace ParkingSystem.Application.Events.EventHandlers;

/// <summary>
/// Automatically listens for vehicle departures (PaymentDue events) and
/// registers a payment request against the driver's linked wallet.
/// </summary>
public sealed class PaymentDueHandler : INotificationHandler<PaymentDue>
{
    private readonly IPaymentService _paymentService;
    private readonly ILogger<PaymentDueHandler> _logger;

    public PaymentDueHandler(IPaymentService paymentService, ILogger<PaymentDueHandler> _logger)
    {
        this._paymentService = paymentService;
        this._logger = _logger;
    }

    public async Task Handle(PaymentDue notification, CancellationToken cancellationToken)
    {
        _logger.LogInformation(
            "Processing PaymentDue event: Session {SessionId}, Driver {UserId}, Amount {Amount} ETB",
            notification.SessionId,
            notification.UserId,
            notification.Amount);

        try
        {
            var result = await _paymentService.RequestPaymentAsync(
                notification.UserId,
                notification.SessionId,
                notification.Amount,
                $"Auto-calculated parking session fee for Session {notification.SessionId}",
                cancellationToken);

            if (result.Success)
            {
                _logger.LogInformation(
                    "Successfully requested payment: ID={PaymentId}, Reference={Reference}",
                    result.PaymentId,
                    result.TransactionReference);
            }
            else
            {
                _logger.LogWarning(
                    "Failed to process payment request: {Error}",
                    result.ErrorMessage);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Unexpected error processing payment request for Session {SessionId}",
                notification.SessionId);
        }
    }
}
