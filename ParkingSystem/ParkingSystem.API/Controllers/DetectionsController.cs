using System;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using MediatR;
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
using ParkingSystem.Domain.Events;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(AuthenticationSchemes = $"{JwtBearerDefaults.AuthenticationScheme},{CameraApiKeyOptions.SchemeName}")]
[Produces("application/json")]
public sealed class DetectionsController : ControllerBase
{
    private readonly IParkingDbContext _db;
    private readonly ICameraService _cameraService;
    private readonly IPublisher _publisher;

    public DetectionsController(
        IParkingDbContext db,
        ICameraService cameraService,
        IPublisher publisher)
    {
        _db = db;
        _cameraService = cameraService;
        _publisher = publisher;
    }

    /// <summary>
    /// Resource-oriented PUT endpoint for reporting a vehicle detection idempotently.
    /// </summary>
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin,BuildingOwner,Camera")]
    [ProducesResponseType(typeof(DetectionResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> PutDetection(Guid id, [FromBody] PutDetectionRequest request, CancellationToken ct)
    {
        // 1. Check if the detection_id already exists in the database
        var existing = await _db.Detections.FirstOrDefaultAsync(d => d.Id == id, ct);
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
            return Ok(new DetectionResult(true, existing.LicensePlate, 1.0, null, null, id.ToString()));
        }

        // 2. Validate request
        var typeUpper = request.Type.ToUpperInvariant();
        if (typeUpper != "ENTRY" && typeUpper != "EXIT")
        {
            return BadRequest(new { error = "Type must be either 'ENTRY' or 'EXIT'." });
        }

        // 3. Resolve camera
        var camera = await _cameraService.GetCameraByIdAsync(request.CameraId, ct);
        if (camera == null)
        {
            return NotFound(new { error = $"Camera with ID {request.CameraId} not found." });
        }

        // 4. Create detection entity
        var detection = new Detection
        {
            Id = id,
            CameraId = request.CameraId,
            LicensePlate = request.Plate,
            Timestamp = request.Timestamp,
            Type = typeUpper
        };

        // 5. Publish domain event
        var result = new DetectionResult(true, request.Plate, 1.0, null, null, id.ToString());
        detection.ResponseJson = JsonSerializer.Serialize(result);

        try
        {
            if (typeUpper == "ENTRY")
            {
                await _publisher.Publish(new VehicleDetected(
                    request.CameraId,
                    request.Plate,
                    camera.SpaceId,
                    request.Timestamp,
                    null,
                    DateTime.UtcNow), ct);
            }
            else
            {
                await _publisher.Publish(new VehicleDeparted(
                    request.CameraId,
                    request.Plate,
                    camera.SpaceId,
                    request.Timestamp,
                    null,
                    DateTime.UtcNow), ct);
            }

            _db.Detections.Add(detection);
            await _db.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = $"Failed to process detection event: {ex.Message}" });
        }

        return Ok(result);
    }
}
