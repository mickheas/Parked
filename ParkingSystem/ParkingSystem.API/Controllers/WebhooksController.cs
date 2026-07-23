using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.Enums;
using System.Text.Json.Serialization;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous] // Webhooks are called by external payment providers
public sealed class WebhooksController : ControllerBase
{
    private readonly IParkingDbContext _db;
    private readonly ILogger<WebhooksController> _logger;

    public WebhooksController(IParkingDbContext db, ILogger<WebhooksController> logger)
    {
        _db = db;
        _logger = logger;
    }

    /// <summary>
    /// Simulated TeleBirr / external gateway webhook endpoint.
    /// Receives asynchronous payment status updates.
    /// </summary>
    [HttpPost("telebirr")]
    public async Task<IActionResult> TeleBirrWebhook([FromBody] TeleBirrWebhookPayload payload, CancellationToken ct)
    {
        _logger.LogInformation("Received webhook from payment provider for Invoice: {InvoiceRef}", payload.OutTradeNo);

        // 1. Find the pending payment by invoice reference
        var payment = await _db.PendingPayments
            .Include(p => p.Session)
                .ThenInclude(s => s!.Space)
                    .ThenInclude(sp => sp!.Building)
            .Include(p => p.User)
            .FirstOrDefaultAsync(p => p.InvoiceReference == payload.OutTradeNo, ct);

        if (payment == null)
        {
            _logger.LogWarning("Webhook received for unknown InvoiceReference: {InvoiceRef}", payload.OutTradeNo);
            return Ok(new { code = "SUCCESS", msg = "Ignored unknown invoice" }); // Always return 200 OK to provider
        }

        if (payment.Status == PaymentStatus.Completed)
        {
            return Ok(new { code = "SUCCESS", msg = "Already processed" });
        }

        // 2. Validate payload status
        if (payload.TradeStatus == "SUCCESS")
        {
            payment.Status = PaymentStatus.Completed;
            payment.GatewayReferenceId = payload.TransactionId;

            // Mark session as paid
            if (payment.Session != null)
            {
                payment.Session.IsPaid = true;
            }

            // Create Transaction record
            var transaction = new Transaction
            {
                Id = Guid.NewGuid(),
                UserId = payment.UserId,
                SessionId = payment.SessionId,
                Amount = payment.Amount,
                Type = TransactionType.Debit,
                Status = PaymentStatus.Completed,
                PaymentMethod = PaymentProvider.TeleBirr,
                PaymentReference = payload.TransactionId,
                DateUtc = DateTime.UtcNow
            };

            _db.Transactions.Add(transaction);

            // Generate Receipt
            var buildingName = payment.Session?.Space?.Building?.Name ?? "Parked Space";
            var receiptContent = $"Parked Receipt\nBuilding: {buildingName}\nAmount: {payment.Amount} ETB\nRef: {transaction.PaymentReference}";

            var receipt = new Receipt
            {
                Id = Guid.NewGuid(),
                SessionId = payment.SessionId,
                UserId = payment.UserId,
                GeneratedAt = DateTime.UtcNow,
                SentViaSMS = true,
                SmsStatus = SmsStatus.Pending,
                Content = receiptContent
            };

            _db.Receipts.Add(receipt);
        }
        else
        {
            payment.Status = PaymentStatus.Failed;
            _logger.LogWarning("Payment failed for Invoice {InvoiceRef}", payload.OutTradeNo);
        }

        await _db.SaveChangesAsync(ct);
        return Ok(new { code = "SUCCESS", msg = "OK" });
    }
}

public sealed class TeleBirrWebhookPayload
{
    [JsonPropertyName("outTradeNo")]
    public string OutTradeNo { get; set; } = string.Empty;

    [JsonPropertyName("transactionId")]
    public string TransactionId { get; set; } = string.Empty;

    [JsonPropertyName("tradeStatus")]
    public string TradeStatus { get; set; } = string.Empty;

    [JsonPropertyName("totalAmount")]
    public decimal TotalAmount { get; set; }
}
