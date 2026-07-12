using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Cameras.Contracts;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Entities;

namespace ParkingSystem.Application.Cameras;

public sealed class CameraService : ICameraService
{
    private readonly IParkingDbContext _db;

    public CameraService(IParkingDbContext db)
    {
        _db = db;
    }

    public async Task<CameraDto> RegisterCameraAsync(RegisterCameraRequest request, CancellationToken ct = default)
    {
        // 1. Verify building exists
        var buildingExists = await _db.Buildings.AnyAsync(b => b.Id == request.BuildingId, ct);
        if (!buildingExists)
        {
            throw new KeyNotFoundException($"Building with ID {request.BuildingId} not found.");
        }

        // 2. Verify IP Address is unique
        var ipExists = await _db.Cameras.AnyAsync(c => c.IpAddress == request.IpAddress, ct);
        if (ipExists)
        {
            throw new InvalidOperationException($"A camera with IP address '{request.IpAddress}' is already registered.");
        }

        // 3. Verify space exists if provided
        if (request.SpaceId.HasValue)
        {
            var spaceExists = await _db.ParkingSpaces.AnyAsync(s => s.Id == request.SpaceId.Value, ct);
            if (!spaceExists)
            {
                throw new KeyNotFoundException($"Parking space with ID {request.SpaceId.Value} not found.");
            }
        }

        var camera = new Camera
        {
            Id = Guid.NewGuid(),
            BuildingId = request.BuildingId,
            Name = request.Name,
            IpAddress = request.IpAddress,
            WebSocketEndpoint = request.WebSocketEndpoint,
            Configuration = request.Configuration,
            IsOnline = false,
            LastHeartbeat = null,
            SpaceId = request.SpaceId
        };

        _db.Cameras.Add(camera);

        // If space is assigned, update the space's CameraId as well
        if (request.SpaceId.HasValue)
        {
            var space = await _db.ParkingSpaces.FirstAsync(s => s.Id == request.SpaceId.Value, ct);
            
            // Clean up any existing space-camera relationship for this camera or space
            var existingSpacesForCamera = await _db.ParkingSpaces
                .Where(s => s.CameraId == camera.Id)
                .ToListAsync(ct);
            foreach (var es in existingSpacesForCamera)
            {
                es.CameraId = null;
            }

            if (space.CameraId.HasValue && space.CameraId.Value != camera.Id)
            {
                // Disassociate space's old camera
                var oldCamera = await _db.Cameras.FirstOrDefaultAsync(c => c.Id == space.CameraId.Value, ct);
                if (oldCamera != null)
                {
                    oldCamera.SpaceId = null;
                }
            }

            space.CameraId = camera.Id;
        }

        await _db.SaveChangesAsync(ct);

        return MapToDto(camera);
    }

    public async Task<CameraDto> UpdateCameraStatusAsync(Guid id, bool isOnline, CancellationToken ct = default)
    {
        var camera = await _db.Cameras.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new KeyNotFoundException($"Camera with ID {id} not found.");

        camera.IsOnline = isOnline;
        if (isOnline)
        {
            camera.LastHeartbeat = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);

        return MapToDto(camera);
    }

    public async Task<CameraDto> AssignCameraToSpaceAsync(Guid id, Guid? spaceId, CancellationToken ct = default)
    {
        var camera = await _db.Cameras.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new KeyNotFoundException($"Camera with ID {id} not found.");

        if (spaceId.HasValue)
        {
            var space = await _db.ParkingSpaces.FirstOrDefaultAsync(s => s.Id == spaceId.Value, ct)
                ?? throw new KeyNotFoundException($"Parking space with ID {spaceId.Value} not found.");

            // Disassociate camera's previous space
            if (camera.SpaceId.HasValue && camera.SpaceId.Value != spaceId.Value)
            {
                var oldSpace = await _db.ParkingSpaces.FirstOrDefaultAsync(s => s.Id == camera.SpaceId.Value, ct);
                if (oldSpace != null)
                {
                    oldSpace.CameraId = null;
                }
            }

            // Disassociate space's previous camera
            if (space.CameraId.HasValue && space.CameraId.Value != id)
            {
                var oldCam = await _db.Cameras.FirstOrDefaultAsync(c => c.Id == space.CameraId.Value, ct);
                if (oldCam != null)
                {
                    oldCam.SpaceId = null;
                }
            }

            camera.SpaceId = spaceId;
            space.CameraId = id;
        }
        else
        {
            // Remove association
            if (camera.SpaceId.HasValue)
            {
                var space = await _db.ParkingSpaces.FirstOrDefaultAsync(s => s.Id == camera.SpaceId.Value, ct);
                if (space != null)
                {
                    space.CameraId = null;
                }
            }
            camera.SpaceId = null;
        }

        await _db.SaveChangesAsync(ct);

        return MapToDto(camera);
    }

    public async Task<IEnumerable<CameraDto>> GetBuildingCamerasAsync(Guid buildingId, CancellationToken ct = default)
    {
        var cameras = await _db.Cameras
            .Where(c => c.BuildingId == buildingId)
            .ToListAsync(ct);

        return cameras.Select(MapToDto);
    }

    public async Task<CameraDto?> GetCameraByIdAsync(Guid id, CancellationToken ct = default)
    {
        var camera = await _db.Cameras.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (camera == null) return null;
        return MapToDto(camera);
    }

    public async Task RecordDetectionAsync(Guid cameraId, bool success, CancellationToken ct = default)
    {
        var camera = await _db.Cameras.FirstOrDefaultAsync(c => c.Id == cameraId, ct);
        if (camera == null) return;

        if (success)
        {
            camera.FailedDetections = 0;
            camera.LastDetectionUtc = DateTime.UtcNow;
        }
        else
        {
            camera.FailedDetections++;
        }

        await _db.SaveChangesAsync(ct);
    }

    public async Task<CameraHealthSummaryDto> GetCameraHealthSummaryAsync(Guid buildingId, CancellationToken ct = default)
    {
        var cameras = await _db.Cameras
            .Where(c => c.BuildingId == buildingId)
            .ToListAsync(ct);

        const int highFailureThreshold = 5;

        return new CameraHealthSummaryDto(
            buildingId,
            TotalCameras: cameras.Count,
            OnlineCameras: cameras.Count(c => c.IsOnline),
            OfflineCameras: cameras.Count(c => !c.IsOnline),
            CamerasWithHighFailureRate: cameras.Count(c => c.FailedDetections >= highFailureThreshold),
            OldestHeartbeat: cameras.Where(c => c.LastHeartbeat.HasValue).Min(c => c.LastHeartbeat),
            NewestHeartbeat: cameras.Where(c => c.LastHeartbeat.HasValue).Max(c => c.LastHeartbeat)
        );
    }

    private static CameraDto MapToDto(Camera c)
    {
        return new CameraDto(
            c.Id,
            c.BuildingId,
            c.SpaceId,
            c.Name,
            c.IpAddress,
            c.WebSocketEndpoint,
            c.IsOnline,
            c.LastHeartbeat,
            c.Configuration
        );
    }
}

