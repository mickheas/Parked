using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Application.Payments;
using ParkingSystem.Application.Payments.Models;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.Enums;
using System.Security.Claims;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[Produces("application/json")]
public sealed class PaymentsSimulatorController : ControllerBase
{
    private readonly IPaymentService _paymentService;
    private readonly IParkingDbContext _db;

    public PaymentsSimulatorController(IPaymentService paymentService, IParkingDbContext db)
    {
        _paymentService = paymentService;
        _db = db;
    }

    /// <summary>
    /// Gets all pending or overdue payment requests for the logged-in driver.
    /// </summary>
    [HttpGet("pending")]
    [ProducesResponseType(typeof(IEnumerable<PendingPaymentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPending(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var pending = await _paymentService.GetUserPendingPaymentsAsync(userId, ct);
        return Ok(pending);
    }

    /// <summary>
    /// Approves a pending push payment notification using the simulated wallet balance.
    /// </summary>
    [HttpPost("approve/{paymentId:guid}")]
    [ProducesResponseType(typeof(PaymentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Approve(Guid paymentId, CancellationToken ct)
    {
        var result = await _paymentService.ApprovePaymentAsync(paymentId, ct);
        if (!result.Success)
        {
            return BadRequest(result);
        }
        return Ok(result);
    }

    /// <summary>
    /// Rejects/declines a pending payment notification request (wallet push).
    /// </summary>
    [HttpPost("reject/{paymentId:guid}")]
    [ProducesResponseType(typeof(PaymentResult), StatusCodes.Status200OK)]
    public async Task<IActionResult> Reject(Guid paymentId, [FromQuery] string? reason, CancellationToken ct)
    {
        var result = await _paymentService.RejectPaymentAsync(paymentId, reason, ct);
        return Ok(result);
    }

    /// <summary>
    /// Tops up the driver's simulated wallet balance with the specified amount.
    /// </summary>
    [HttpPost("topup")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> TopUp([FromQuery] decimal amount, CancellationToken ct)
    {
        if (amount <= 0)
        {
            return BadRequest(new { error = "Top up amount must be greater than zero." });
        }

        var userId = GetCurrentUserId();
        
        // Update domain user wallet balance
        var domainUser = await _db.DomainUsers.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (domainUser != null)
        {
            domainUser.WalletBalance += amount;
        }


        
        // Wait, let's load Identity User via db context directly since IdentityDbContext exposes it:
        var userManager = HttpContext.RequestServices.GetService<Microsoft.AspNetCore.Identity.UserManager<ParkingSystem.Infrastructure.Identity.ApplicationUser>>();
        if (userManager != null)
        {
            var user = await userManager.FindByIdAsync(userId.ToString());
            if (user != null)
            {
                user.WalletBalance += amount;
                await userManager.UpdateAsync(user);
            }
        }

        await _db.SaveChangesAsync(ct);

        return Ok(new { 
            message = $"Wallet successfully topped up by {amount} ETB.", 
            newBalance = domainUser?.WalletBalance ?? 0m 
        });
    }

    /// <summary>
    /// Gets all payment accounts (linked phone numbers for TeleBirr/CBE Birr) for the driver.
    /// </summary>
    [HttpGet("accounts")]
    [ProducesResponseType(typeof(IEnumerable<PaymentAccountDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAccounts(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var accounts = await _db.PaymentAccounts
            .Where(pa => pa.UserId == userId)
            .Select(pa => new PaymentAccountDto(pa.Id, pa.Provider.ToString(), pa.PhoneNumber, pa.IsDefault))
            .ToListAsync(ct);
        return Ok(accounts);
    }

    /// <summary>
    /// Links a new TeleBirr or CBE Birr account (phone number) for wallet payments.
    /// </summary>
    [HttpPost("accounts")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateAccount([FromBody] CreatePaymentAccountRequest request, CancellationToken ct)
    {
        if (!Enum.TryParse<PaymentProvider>(request.Provider, true, out var provider))
        {
            return BadRequest(new { error = $"Invalid provider '{request.Provider}'. Must be 'TeleBirr' or 'CBEBirr'." });
        }

        var userId = GetCurrentUserId();

        // If default is requested, clear other defaults first
        if (request.IsDefault)
        {
            var otherDefaults = await _db.PaymentAccounts
                .Where(pa => pa.UserId == userId && pa.IsDefault)
                .ToListAsync(ct);
            foreach (var account in otherDefaults)
            {
                account.IsDefault = false;
            }
        }

        var newAccount = new PaymentAccount
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Provider = provider,
            PhoneNumber = request.PhoneNumber,
            IsVerified = true,
            IsDefault = request.IsDefault,
            LinkedAt = DateTime.UtcNow
        };

        _db.PaymentAccounts.Add(newAccount);
        await _db.SaveChangesAsync(ct);

        return StatusCode(StatusCodes.Status201Created, new PaymentAccountDto(
            newAccount.Id,
            newAccount.Provider.ToString(),
            newAccount.PhoneNumber,
            newAccount.IsDefault
        ));
    }

    private Guid GetCurrentUserId()
    {
        var idStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(idStr, out var userId))
        {
            throw new InvalidOperationException("User is not authenticated or user ID is invalid.");
        }
        return userId;
    }
}

public sealed record PaymentAccountDto(Guid Id, string Provider, string PhoneNumber, bool IsDefault);
public sealed record CreatePaymentAccountRequest(string Provider, string PhoneNumber, bool IsDefault);
