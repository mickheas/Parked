using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ParkingSystem.Application.Cameras;
using ParkingSystem.Application.Cameras.Contracts;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Events;
using MediatR;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[Produces("application/json")]
public sealed class CamerasController : ControllerBase
{
    private readonly ICameraService _cameraService;
    private readonly IOcrService _ocrService;
    private readonly IPublisher _publisher;

    public CamerasController(ICameraService cameraService, IOcrService ocrService, IPublisher publisher)
    {
        _cameraService = cameraService;
        _ocrService = ocrService;
        _publisher = publisher;
    }

    [HttpPost]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(CameraDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Register([FromBody] RegisterCameraRequest request, CancellationToken ct)
    {
        try
        {
            var camera = await _cameraService.RegisterCameraAsync(request, ct);
            return StatusCode(StatusCodes.Status201Created, camera);
        }
        catch (Exception ex) when (ex is InvalidOperationException || ex is KeyNotFoundException)
        {
            return BadRequest(new { error = ex.Message });
        }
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
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> AssignSpace(Guid id, [FromQuery] Guid? spaceId, CancellationToken ct)
    {
        try
        {
            var camera = await _cameraService.AssignCameraToSpaceAsync(id, spaceId, ct);
            return Ok(camera);
        }
        catch (Exception ex) when (ex is KeyNotFoundException)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPut("{id:guid}/status")]
    [Authorize(Roles = "Admin,BuildingOwner")]
    [ProducesResponseType(typeof(CameraDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromQuery] bool isOnline, CancellationToken ct)
    {
        try
        {
            var camera = await _cameraService.UpdateCameraStatusAsync(id, isOnline, ct);
            return Ok(camera);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }

    // Allows manual/simulated vehicle detection via HTTP POST (e.g. for testing)
    [HttpPost("{id:guid}/detect")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ReportDetection(Guid id, [FromBody] SimulateDetectionRequest request, CancellationToken ct)
    {
        var camera = await _cameraService.GetCameraByIdAsync(id, ct);
        if (camera == null)
        {
            return NotFound(new { error = $"Camera with ID {id} not found." });
        }

        // Call OCR Service
        OcrResult ocrResult;
        bool isUrl = request.ImagePayload.StartsWith("http://", StringComparison.OrdinalIgnoreCase) || 
                     request.ImagePayload.StartsWith("https://", StringComparison.OrdinalIgnoreCase);

        if (isUrl)
        {
            ocrResult = await _ocrService.ReadLicensePlateAsync(request.ImagePayload, ct);
        }
        else
        {
            try
            {
                byte[] bytes = Convert.FromBase64String(request.ImagePayload);
                ocrResult = await _ocrService.ReadLicensePlateAsync(bytes, ct);
            }
            catch
            {
                byte[] bytes = System.Text.Encoding.UTF8.GetBytes(request.ImagePayload);
                ocrResult = await _ocrService.ReadLicensePlateAsync(bytes, ct);
            }
        }

        if (ocrResult.IsSuccess && ocrResult.Confidence >= 0.8)
        {
            if (request.IsEntry)
            {
                await _publisher.Publish(new VehicleDetected(
                    id,
                    ocrResult.LicensePlate,
                    camera.SpaceId,
                    DateTime.UtcNow,
                    isUrl ? request.ImagePayload : null,
                    DateTime.UtcNow
                ), ct);
            }
            else
            {
                await _publisher.Publish(new VehicleDeparted(
                    id,
                    ocrResult.LicensePlate,
                    camera.SpaceId,
                    DateTime.UtcNow,
                    isUrl ? request.ImagePayload : null,
                    DateTime.UtcNow
                ), ct);
            }
            return Ok(new { success = true, plate = ocrResult.LicensePlate, confidence = ocrResult.Confidence });
        }
        else
        {
            await _publisher.Publish(new OcrFailed(
                id,
                ocrResult.ErrorMessage ?? "Low confidence",
                isUrl ? request.ImagePayload : null,
                DateTime.UtcNow,
                DateTime.UtcNow
            ), ct);
            return BadRequest(new { success = false, error = ocrResult.ErrorMessage ?? "OCR Confidence too low." });
        }
    }
}

public sealed record SimulateDetectionRequest(
    string ImagePayload,
    bool IsEntry
);
