using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParkingSystem.API.Auth;
using ParkingSystem.Application.Cameras;
using ParkingSystem.Application.Cameras.Contracts;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Entities;
using System;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(AuthenticationSchemes = $"{JwtBearerDefaults.AuthenticationScheme},{CameraApiKeyOptions.SchemeName}")]
[Produces("application/json")]
public sealed class CamerasController : ControllerBase
{
    private readonly ICameraService _cameraService;
    private readonly ICameraEventProcessor _eventProcessor;
    private readonly IParkingDbContext _db;

    public CamerasController(
        ICameraService cameraService,
        ICameraEventProcessor eventProcessor,
        IParkingDbContext db)
    {
        _cameraService = cameraService;
        _eventProcessor = eventProcessor;
        _db = db;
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
        if (Request.Headers.TryGetValue("Idempotency-Key", out var keyHeader) && 
            Guid.TryParse(keyHeader, out var key))
        {
            var existing = await _db.Detections.FirstOrDefaultAsync(d => d.Id == key, ct);
            if (existing != null)
            {
                if (!string.IsNullOrEmpty(existing.ResponseJson))
                {
                    var cachedResult = JsonSerializer.Deserialize<DetectionResult>(existing.ResponseJson);
                    if (cachedResult != null)
                    {
                        return Ok(cachedResult);
                    }
                }
                return Ok(new DetectionResult(true, existing.LicensePlate, 1.0, null, null, key.ToString()));
            }
        }

        var result = await _eventProcessor.ProcessEntryDetectionAsync(id, request, ct);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        if (Request.Headers.TryGetValue("Idempotency-Key", out var savedKeyHeader) && 
            Guid.TryParse(savedKeyHeader, out var savedKey))
        {
            var detection = new Detection
            {
                Id = savedKey,
                CameraId = id,
                LicensePlate = result.LicensePlate ?? "UNKNOWN",
                Timestamp = request.CapturedAtUtc,
                Type = "ENTRY",
                ResponseJson = JsonSerializer.Serialize(result)
            };
            _db.Detections.Add(detection);
            await _db.SaveChangesAsync(ct);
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
        if (Request.Headers.TryGetValue("Idempotency-Key", out var keyHeader) && 
            Guid.TryParse(keyHeader, out var key))
        {
            var existing = await _db.Detections.FirstOrDefaultAsync(d => d.Id == key, ct);
            if (existing != null)
            {
                if (!string.IsNullOrEmpty(existing.ResponseJson))
                {
                    var cachedResult = JsonSerializer.Deserialize<DetectionResult>(existing.ResponseJson);
                    if (cachedResult != null)
                    {
                        return Ok(cachedResult);
                    }
                }
                return Ok(new DetectionResult(true, existing.LicensePlate, 1.0, null, null, key.ToString()));
            }
        }

        var result = await _eventProcessor.ProcessDepartureDetectionAsync(id, request, ct);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        if (Request.Headers.TryGetValue("Idempotency-Key", out var savedKeyHeader) && 
            Guid.TryParse(savedKeyHeader, out var savedKey))
        {
            var detection = new Detection
            {
                Id = savedKey,
                CameraId = id,
                LicensePlate = result.LicensePlate ?? "UNKNOWN",
                Timestamp = request.CapturedAtUtc,
                Type = "EXIT",
                ResponseJson = JsonSerializer.Serialize(result)
            };
            _db.Detections.Add(detection);
            await _db.SaveChangesAsync(ct);
        }

        return Ok(result);
    }
}
