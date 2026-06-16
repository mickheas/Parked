using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ParkingSystem.Application.Auth;
using ParkingSystem.Application.Auth.Contracts;

namespace ParkingSystem.API.Controllers;

/// <summary>
/// Handles user authentication: OTP, registration, login, and token refresh.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IOtpService _otpService;

    public AuthController(IAuthService authService, IOtpService otpService)
    {
        _authService = authService;
        _otpService = otpService;
    }

    // POST api/auth/send-otp
    /// <summary>
    /// Sends a one-time password to the given phone number.
    /// Must be called before registering a new account.
    /// </summary>
    [HttpPost("send-otp")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SendOtp(
        [FromBody] SendOtpRequest request,
        CancellationToken cancellationToken)
    {
        if (!PhoneNumberValidator.IsValid(request.Phone))
            return BadRequest(new { error = $"'{request.Phone}' is not a valid phone number." });

        await _otpService.SendOtpAsync(request.Phone, cancellationToken);
        return NoContent();
    }

    // POST api/auth/register
    /// <summary>
    /// Creates a new Driver account. Requires a valid OTP from send-otp first.
    /// </summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Register(
        [FromBody] RegisterRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.RegisterAsync(request, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    // POST api/auth/login
    /// <summary>
    /// Authenticates an existing Driver and returns a JWT access token + refresh token.
    /// Admin, Guard, and BuildingOwner accounts must use their dedicated login endpoints.
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.LoginAsync(request, cancellationToken);
            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }

    // POST api/auth/login-admin
    /// <summary>
    /// Authenticates an Admin account. Drivers/Guards/Owners must use their own endpoints.
    /// </summary>
    [HttpPost("login-admin")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> LoginAdmin(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.LoginWithRoleAsync(request, "Admin", cancellationToken);
            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }

    // POST api/auth/login-guard
    /// <summary>
    /// Authenticates a Guard account.
    /// </summary>
    [HttpPost("login-guard")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> LoginGuard(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.LoginWithRoleAsync(request, "Guard", cancellationToken);
            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }

    // POST api/auth/login-owner
    /// <summary>
    /// Authenticates a BuildingOwner account.
    /// </summary>
    [HttpPost("login-owner")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> LoginOwner(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.LoginWithRoleAsync(request, "BuildingOwner", cancellationToken);
            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }

    // POST api/auth/refresh
    /// <summary>
    /// Issues a new access token using a valid refresh token.
    /// The old refresh token is revoked and replaced.
    /// </summary>
    [HttpPost("refresh")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Refresh(
        [FromBody] RefreshTokenRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.RefreshAsync(request, cancellationToken);
            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }

    // POST api/auth/register-owner
    /// <summary>
    /// Creates a new BuildingOwner account. Requires a valid OTP from send-otp first.
    /// </summary>
    [HttpPost("register-owner")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> RegisterOwner(
        [FromBody] RegisterOwnerRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.RegisterOwnerAsync(request, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    // POST api/auth/register-guard
    /// <summary>
    /// Creates a new Guard account via self-registration. Requires a valid OTP from send-otp first.
    /// </summary>
    [HttpPost("register-guard")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> RegisterGuard(
        [FromBody] RegisterGuardRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.RegisterGuardAsync(request, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    // POST api/auth/create-guard
    /// <summary>
    /// Admin-only: Creates a Guard account without requiring OTP verification.
    /// The admin vouches for the guard's identity.
    /// </summary>
    [HttpPost("create-guard")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateGuard(
        [FromBody] CreateGuardRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await _authService.CreateGuardAsync(request, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
}

/// <summary>Request body for the send-otp endpoint.</summary>
public sealed record SendOtpRequest(string Phone);
