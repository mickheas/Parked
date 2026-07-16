namespace ParkingSystem.Application.Payments.Models;

public sealed record PaymentResult(
    bool Success,
    Guid? PaymentId,
    string? TransactionReference,
    string? ErrorMessage
);

public sealed record PaymentStatusResult(
    Guid PaymentId,
    Guid SessionId,
    decimal Amount,
    string Status,          // Pending, Paid, Overdue, Rejected
    DateTime CreatedAtUtc,
    DateTime? PaidAtUtc
);

public sealed record PendingPaymentDto(
    Guid Id,
    Guid SessionId,
    Guid UserId,
    decimal Amount,
    string Status,
    string? InvoiceReference,
    string? BuildingName,
    string? VehiclePlate,
    string? SpaceNumber,
    DateTime? EntryTimeUtc,
    DateTime? ExitTimeUtc,
    DateTime CreatedAtUtc,
    DateTime DueDate
);
