using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ParkingSystem.Application.Vehicles;
using ParkingSystem.Application.Vehicles.Contracts;
using System.Security.Claims;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[Produces("application/json")]
public sealed class VehiclesController : ControllerBase
{
    private readonly IVehicleService _vehicleService;

    public VehiclesController(IVehicleService vehicleService)
    {
        _vehicleService = vehicleService;
    }

    /// <summary>
    /// Registers a new vehicle for the authenticated Driver (defaults to unverified).
    /// </summary>
    [HttpPost("register")]
    [Authorize(Roles = "Driver")]
    [ProducesResponseType(typeof(VehicleDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Register(
        [FromBody] RegisterVehicleRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var userId = GetCurrentUserId();
            var vehicle = await _vehicleService.RegisterVehicleAsync(request.LicensePlate, userId, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, vehicle);
        }
        catch (Exception ex) when (ex is InvalidOperationException || ex is ArgumentException)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Registers a vehicle on-site by a Guard or Admin (immediately verified).
    /// Creates a provisional driver account if the phone number is unregistered.
    /// </summary>
    [HttpPost("guard-register")]
    [Authorize(Roles = "Guard,Admin")]
    [ProducesResponseType(typeof(VehicleDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GuardRegister(
        [FromBody] GuardRegistrationRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var guardUserId = GetCurrentUserId();
            var vehicle = await _vehicleService.GuardRegisterVehicleAsync(request.LicensePlate, request.Phone, guardUserId, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, vehicle);
        }
        catch (Exception ex) when (ex is InvalidOperationException || ex is ArgumentException)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Verifies a vehicle's license plate (Guard or Admin only).
    /// </summary>
    [HttpPost("{id:guid}/verify")]
    [Authorize(Roles = "Guard,Admin")]
    [ProducesResponseType(typeof(VehicleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Verify(
        Guid id,
        CancellationToken cancellationToken)
    {
        try
        {
            var vehicle = await _vehicleService.VerifyVehicleAsync(id, cancellationToken);
            return Ok(vehicle);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Links another driver (by phone number) to the authenticated user's vehicle.
    /// </summary>
    [HttpPost("{id:guid}/drivers")]
    [ProducesResponseType(typeof(VehicleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> AddAssociatedDriver(
        Guid id,
        [FromBody] AddDriverRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var userId = GetCurrentUserId();
            var vehicle = await _vehicleService.AddAssociatedDriverAsync(id, request.Phone, userId, cancellationToken);
            return Ok(vehicle);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = ex.Message });
        }
        catch (Exception ex) when (ex is InvalidOperationException || ex is ArgumentException)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Lists all active vehicles (owned and associated) for the authenticated user.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<VehicleDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyVehicles(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var vehicles = await _vehicleService.GetUserVehiclesAsync(userId, cancellationToken);
        return Ok(vehicles);
    }

    /// <summary>
    /// Deactivates a vehicle (primary owner only).
    /// </summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(typeof(VehicleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Deactivate(
        Guid id,
        CancellationToken cancellationToken)
    {
        try
        {
            var userId = GetCurrentUserId();
            var vehicle = await _vehicleService.DeactivateVehicleAsync(id, userId, cancellationToken);
            return Ok(vehicle);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = ex.Message });
        }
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

public sealed record AddDriverRequest(string Phone);
