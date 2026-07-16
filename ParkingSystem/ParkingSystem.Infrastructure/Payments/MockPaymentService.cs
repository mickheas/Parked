using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Application.Payments;
using ParkingSystem.Application.Payments.Models;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.Enums;
using System.Text;

namespace ParkingSystem.Infrastructure.Payments;

public sealed class MockPaymentService : IPaymentService
{
    private readonly IParkingDbContext _db;
    private readonly ILogger<MockPaymentService> _logger;

    public MockPaymentService(IParkingDbContext db, ILogger<MockPaymentService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<PaymentResult> RequestPaymentAsync(
        Guid userId,
        Guid sessionId,
        decimal amount,
        string description,
        CancellationToken ct)
    {
        _logger.LogInformation("Requesting payment for Session {SessionId}, Amount {Amount} ETB", sessionId, amount);

        // Check if there is an existing pending payment for this session to avoid duplicates
        var existing = await _db.PendingPayments
            .FirstOrDefaultAsync(p => p.SessionId == sessionId, ct);
        if (existing != null)
        {
            return new PaymentResult(true, existing.Id, existing.InvoiceReference, null);
        }

        // Determine if user has a default linked payment account
        var linkedAccount = await _db.PaymentAccounts
            .FirstOrDefaultAsync(pa => pa.UserId == userId && pa.IsDefault, ct)
            ?? await _db.PaymentAccounts
            .FirstOrDefaultAsync(pa => pa.UserId == userId, ct);

        var paymentId = Guid.NewGuid();
        var invoiceRef = "INV-" + Guid.NewGuid().ToString("N").Substring(0, 10).ToUpperInvariant();

        var pendingPayment = new PendingPayment
        {
            Id = paymentId,
            SessionId = sessionId,
            UserId = userId,
            Amount = amount,
            DueDate = DateTime.UtcNow.AddMinutes(5),
            InvoiceReference = invoiceRef,
            Status = linkedAccount != null ? PaymentStatus.Pending : PaymentStatus.Overdue,
            RemindersSent = 0,
            CreatedAt = DateTime.UtcNow
        };

        _db.PendingPayments.Add(pendingPayment);
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Created PendingPayment {PaymentId} with Status {Status}", paymentId, pendingPayment.Status);

        return new PaymentResult(true, paymentId, invoiceRef, null);
    }

    public async Task<PaymentStatusResult> CheckStatusAsync(Guid paymentId, CancellationToken ct)
    {
        var payment = await _db.PendingPayments
            .FirstOrDefaultAsync(p => p.Id == paymentId, ct)
            ?? throw new KeyNotFoundException($"Payment request with ID {paymentId} not found.");

        return new PaymentStatusResult(
            payment.Id,
            payment.SessionId,
            payment.Amount,
            payment.Status.ToString(),
            payment.CreatedAt,
            payment.Status == PaymentStatus.Completed ? DateTime.UtcNow : null
        );
    }

    public async Task<PaymentResult> ApprovePaymentAsync(Guid paymentId, CancellationToken ct)
    {
        _logger.LogInformation("Approving payment {PaymentId}", paymentId);

        var payment = await _db.PendingPayments
            .Include(p => p.Session)
                .ThenInclude(s => s!.Space)
                    .ThenInclude(sp => sp!.Building)
            .Include(p => p.User)
            .FirstOrDefaultAsync(p => p.Id == paymentId, ct)
            ?? throw new KeyNotFoundException($"Payment request with ID {paymentId} not found.");

        if (payment.Status == PaymentStatus.Completed)
        {
            return new PaymentResult(true, payment.Id, payment.InvoiceReference, "Payment already completed.");
        }

        var driver = await _db.DomainUsers.FirstOrDefaultAsync(u => u.Id == payment.UserId, ct)
            ?? throw new KeyNotFoundException($"Driver User with ID {payment.UserId} not found.");

        // Deduct from simulated driver wallet
        if (driver.WalletBalance < payment.Amount)
        {
            _logger.LogWarning("Insufficient balance for User {UserId}. Required: {Required}, Available: {Available}", 
                payment.UserId, payment.Amount, driver.WalletBalance);

            payment.Status = PaymentStatus.Failed;
            await _db.SaveChangesAsync(ct);

            return new PaymentResult(false, payment.Id, null, "Insufficient wallet balance. Please top up your wallet.");
        }

        driver.WalletBalance -= payment.Amount;

        // Mark session as paid
        if (payment.Session != null)
        {
            payment.Session.IsPaid = true;
        }

        payment.Status = PaymentStatus.Completed;

        // Resolve payment method provider
        var defaultAccount = await _db.PaymentAccounts
            .FirstOrDefaultAsync(pa => pa.UserId == payment.UserId && pa.IsDefault, ct);
        var provider = defaultAccount?.Provider ?? PaymentProvider.TeleBirr;

        // Add Transaction record
        var transaction = new Transaction
        {
            Id = Guid.NewGuid(),
            UserId = payment.UserId,
            SessionId = payment.SessionId,
            Amount = payment.Amount,
            Type = TransactionType.Debit,
            Status = PaymentStatus.Completed,
            PaymentMethod = provider,
            PaymentReference = "TXN-" + Guid.NewGuid().ToString("N").Substring(0, 10).ToUpperInvariant(),
            DateUtc = DateTime.UtcNow
        };

        _db.Transactions.Add(transaction);

        // Generate Receipt
        var buildingName = payment.Session?.Space?.Building?.Name ?? "Parked Space";
        var entryTime = payment.Session?.EntryTimeUtc.ToLocalTime().ToString("g") ?? "N/A";
        var exitTime = payment.Session?.ExitTimeUtc?.ToLocalTime().ToString("g") ?? "N/A";
        var duration = payment.Session?.ExitTimeUtc != null 
            ? (payment.Session.ExitTimeUtc.Value - payment.Session.EntryTimeUtc).TotalMinutes 
            : 0;

        var receiptContent = new StringBuilder()
            .AppendLine("Parked Smart Parking Receipt")
            .AppendLine("---------------------------")
            .AppendLine($"Building: {buildingName}")
            .AppendLine($"Vehicle: {payment.Session?.Vehicle?.LicensePlate ?? "N/A"}")
            .AppendLine($"Space: {payment.Session?.Space?.SpaceNumber ?? "N/A"}")
            .AppendLine($"Entry: {entryTime}")
            .AppendLine($"Exit: {exitTime}")
            .AppendLine($"Duration: {Math.Round(duration)} min")
            .AppendLine($"Amount Paid: {payment.Amount} ETB")
            .AppendLine($"Method: {provider}")
            .AppendLine($"Reference: {transaction.PaymentReference}")
            .AppendLine("---------------------------")
            .AppendLine("Thank you for using Parked!")
            .ToString();

        var receipt = new Receipt
        {
            Id = Guid.NewGuid(),
            SessionId = payment.SessionId,
            UserId = payment.UserId,
            GeneratedAt = DateTime.UtcNow,
            SentViaSMS = true,
            SmsStatus = SmsStatus.Sent,
            Content = receiptContent
        };

        _db.Receipts.Add(receipt);

        await _db.SaveChangesAsync(ct);
        _logger.LogInformation("Payment {PaymentId} successfully approved and completed", paymentId);

        return new PaymentResult(true, payment.Id, transaction.PaymentReference, null);
    }

    public async Task<PaymentResult> RejectPaymentAsync(Guid paymentId, string? reason, CancellationToken ct)
    {
        _logger.LogInformation("Rejecting payment {PaymentId}. Reason: {Reason}", paymentId, reason);

        var payment = await _db.PendingPayments
            .FirstOrDefaultAsync(p => p.Id == paymentId, ct)
            ?? throw new KeyNotFoundException($"Payment request with ID {paymentId} not found.");

        if (payment.Status == PaymentStatus.Completed)
        {
            return new PaymentResult(false, payment.Id, null, "Cannot reject an already completed payment.");
        }

        payment.Status = PaymentStatus.Overdue; // Keep as overdue for manual settlement
        await _db.SaveChangesAsync(ct);

        return new PaymentResult(true, payment.Id, null, null);
    }

    public async Task<IEnumerable<PendingPaymentDto>> GetUserPendingPaymentsAsync(Guid userId, CancellationToken ct)
    {
        var list = await _db.PendingPayments
            .Include(p => p.Session)
                .ThenInclude(s => s!.Space)
                    .ThenInclude(sp => sp!.Building)
            .Include(p => p.Session)
                .ThenInclude(s => s!.Vehicle)
            .Where(p => p.UserId == userId && p.Status != PaymentStatus.Completed)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(ct);

        return list.Select(p => new PendingPaymentDto(
            p.Id,
            p.SessionId,
            p.UserId,
            p.Amount,
            p.Status.ToString(),
            p.InvoiceReference,
            p.Session?.Space?.Building?.Name,
            p.Session?.Vehicle?.LicensePlate,
            p.Session?.Space?.SpaceNumber,
            p.Session?.EntryTimeUtc,
            p.Session?.ExitTimeUtc,
            p.CreatedAt,
            p.DueDate
        ));
    }
}
