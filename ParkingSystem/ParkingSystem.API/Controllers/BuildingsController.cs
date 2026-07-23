using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ParkingSystem.Application.Buildings;
using ParkingSystem.Application.Buildings.Contracts;
using System.Security.Claims;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[Produces("application/json")]
public sealed class BuildingsController : ControllerBase
{
    private readonly IBuildingService _buildingService;

    public BuildingsController(IBuildingService buildingService)
    {
        _buildingService = buildingService;
    }

    /// <summary>
    /// Creates a new building (BuildingOwner or Admin only).
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(BuildingDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create(
        [FromBody] CreateBuildingRequest request,
        CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var building = await _buildingService.CreateBuildingAsync(request, userId, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, building);
    }

    /// <summary>
    /// Updates an existing building (BuildingOwner or Admin only).
    /// </summary>
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(BuildingDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Update(
        Guid id,
        [FromBody] UpdateBuildingRequest request,
        CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var building = await _buildingService.UpdateBuildingAsync(id, request, userId, cancellationToken);
        return Ok(building);
    }

    /// <summary>
    /// Bulk adds parking spaces to a building (BuildingOwner or Admin only).
    /// </summary>
    [HttpPost("{id:guid}/spaces")]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> AddSpaces(
        Guid id,
        [FromBody] AddSpacesRequest request,
        CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var success = await _buildingService.AddParkingSpacesAsync(id, request, userId, cancellationToken);
        if (!success)
        {
            return BadRequest(new { error = "Failed to add parking spaces. Number of spaces must be greater than zero." });
        }
        return Ok(new { message = $"{request.NumberOfSpaces} spaces successfully generated with prefix '{request.Prefix}'." });
    }

    /// <summary>
    /// Lists all buildings owned by the authenticated owner or all buildings if Admin.
    /// </summary>
    [HttpGet("my")]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(IEnumerable<BuildingDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyBuildings(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var isAdmin = User.IsInRole("Admin");
        var buildings = isAdmin 
            ? await _buildingService.GetAllBuildingsAsync(cancellationToken)
            : await _buildingService.GetBuildingsByOwnerAsync(userId, cancellationToken);
        return Ok(buildings);
    }

    /// <summary>
    /// Gets all available (unoccupied) parking spaces in a specific building.
    /// </summary>
    [HttpGet("{id:guid}/spaces/available")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(IEnumerable<ParkingSpaceDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAvailableSpaces(
        Guid id,
        CancellationToken cancellationToken)
    {
        var spaces = await _buildingService.GetAvailableSpacesAsync(id, cancellationToken);
        return Ok(spaces);
    }

    /// <summary>
    /// Gets details of a specific building by ID.
    /// </summary>
    [HttpGet("{id:guid}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(BuildingDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetById(
        Guid id,
        CancellationToken cancellationToken)
    {
        var building = await _buildingService.GetBuildingByIdAsync(id, cancellationToken);
        if (building == null)
        {
            return NotFound(new { error = $"Building with ID {id} not found." });
        }
        return Ok(building);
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
