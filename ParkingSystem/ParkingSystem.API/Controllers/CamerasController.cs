using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using ParkingSystem.API.Auth;
using ParkingSystem.Application.Cameras;
using ParkingSystem.Application.Cameras.Contracts;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(AuthenticationSchemes = $"{JwtBearerDefaults.AuthenticationScheme},{CameraApiKeyOptions.SchemeName}")]
[Produces("application/json")]
public sealed class CamerasController : ControllerBase
{
    private readonly ICameraService _cameraService;
    private readonly ICameraEventProcessor _eventProcessor;

    public CamerasController(ICameraService cameraService, ICameraEventProcessor eventProcessor)
    {
        _cameraService = cameraService;
        _eventProcessor = eventProcessor;
    }

    [HttpPost]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(CameraDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> Register([FromBody] RegisterCameraRequest request, CancellationToken ct)
    {
        var camera = await _cameraService.RegisterCameraAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created, camera);
    }

    [HttpGet("building/{buildingId:guid}")]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(IEnumerable<CameraDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetBuildingCameras(Guid buildingId, CancellationToken ct)
    {
        var cameras = await _cameraService.GetBuildingCamerasAsync(buildingId, ct);
        return Ok(cameras);
    }

    [HttpPost("{id:guid}/assign-space")]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(CameraDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> AssignSpace(Guid id, [FromQuery] Guid? spaceId, CancellationToken ct)
    {
        var camera = await _cameraService.AssignCameraToSpaceAsync(id, spaceId, ct);
        return Ok(camera);
    }

    [HttpPut("{id:guid}/status")]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(CameraDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromQuery] bool isOnline, CancellationToken ct)
    {
        var camera = await _cameraService.UpdateCameraStatusAsync(id, isOnline, ct);
        return Ok(camera);
    }

    [HttpGet("building/{buildingId:guid}/health")]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(CameraHealthSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCameraHealth(Guid buildingId, CancellationToken ct)
    {
        var summary = await _cameraService.GetCameraHealthSummaryAsync(buildingId, ct);
        return Ok(summary);
    }

    /// <summary>
    /// HTTP endpoint for reporting vehicle entry detections.
    /// Accessible by Admins, Building Owners, or authenticated Cameras.
    /// </summary>
    [HttpPost("{id:guid}/detect")]
    [Authorize(Roles = "Admin,BuildingOwner,Camera")]
    [ProducesResponseType(typeof(DetectionResult), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReportDetection(Guid id, [FromBody] DetectionRequest request, CancellationToken ct)
    {
        var result = await _eventProcessor.ProcessEntryDetectionAsync(id, request, ct);
        if (!result.Success)
        {
            return BadRequest(result);
        }
        return Ok(result);
    }

    /// <summary>
    /// HTTP endpoint for reporting vehicle departure detections.
    /// Accessible by Admins, Building Owners, or authenticated Cameras.
    /// </summary>
    [HttpPost("{id:guid}/depart")]
    [Authorize(Roles = "Admin,BuildingOwner,Camera")]
    [ProducesResponseType(typeof(DetectionResult), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReportDeparture(Guid id, [FromBody] DetectionRequest request, CancellationToken ct)
    {
        var result = await _eventProcessor.ProcessDepartureDetectionAsync(id, request, ct);
        if (!result.Success)
        {
            return BadRequest(result);
        }
        return Ok(result);
    }
}
