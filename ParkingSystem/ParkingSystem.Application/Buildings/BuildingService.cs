using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Buildings.Contracts;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Application.Search;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.ValueObjects;

namespace ParkingSystem.Application.Buildings;

public sealed class BuildingService : IBuildingService
{
    private readonly IParkingDbContext _context;
    private readonly ILocationSearchService _searchService;

    public BuildingService(IParkingDbContext context, ILocationSearchService searchService)
    {
        _context = context;
        _searchService = searchService;
    }

    public async Task<BuildingDto> CreateBuildingAsync(CreateBuildingRequest request, Guid ownerId, CancellationToken ct = default)
    {
        // 1. Resolve location (supplied coordinates or geocode fallback)
        GeoLocation location;
        if (request.Latitude.HasValue && request.Longitude.HasValue)
        {
            location = new GeoLocation(request.Latitude.Value, request.Longitude.Value);
        }
        else
        {
            location = await _searchService.GeocodeAddressAsync(request.Address, ct) 
                           ?? new GeoLocation(0, 0);
        }

        // 2. Set default price (40.00m ETB) if not provided
        var price = request.PricePerHour ?? 40.00m;

        // 3. Create Building entity
        var building = new Building
        {
            Id = Guid.NewGuid(),
            Name = request.Name,
            Address = request.Address,
            Location = location,
            ImageUrl = request.ImageUrl,
            TotalSpaces = 0,
            PricePerHour = price,
            OwnerId = ownerId,
            IsActive = true
        };

        _context.Buildings.Add(building);
        await _context.SaveChangesAsync(ct);

        return MapToDto(building);
    }

    public async Task<BuildingDto> UpdateBuildingAsync(Guid id, UpdateBuildingRequest request, Guid ownerId, CancellationToken ct = default)
    {
        var building = await _context.Buildings
            .Include(b => b.ParkingSpaces)
            .FirstOrDefaultAsync(b => b.Id == id && b.IsActive, ct);

        if (building == null)
        {
            throw new KeyNotFoundException($"Building with ID {id} not found.");
        }

        if (building.OwnerId != ownerId)
        {
            throw new UnauthorizedAccessException("You do not own this building.");
        }

        // If the address changed, re-geocode it
        if (!string.Equals(building.Address, request.Address, StringComparison.OrdinalIgnoreCase))
        {
            var location = await _searchService.GeocodeAddressAsync(request.Address, ct);
            if (location != null)
            {
                building.Location = location;
            }
        }

        building.Name = request.Name;
        building.Address = request.Address;
        building.PricePerHour = request.PricePerHour;
        building.ImageUrl = request.ImageUrl;

        await _context.SaveChangesAsync(ct);

        return MapToDto(building);
    }

    public async Task<bool> AddParkingSpacesAsync(Guid buildingId, AddSpacesRequest request, Guid ownerId, CancellationToken ct = default)
    {
        var building = await _context.Buildings
            .Include(b => b.ParkingSpaces)
            .FirstOrDefaultAsync(b => b.Id == buildingId && b.IsActive, ct);

        if (building == null)
        {
            throw new KeyNotFoundException($"Building with ID {buildingId} not found.");
        }

        if (building.OwnerId != ownerId)
        {
            throw new UnauthorizedAccessException("You do not own this building.");
        }

        if (request.NumberOfSpaces <= 0)
        {
            return false;
        }

        var existingSpaces = building.ParkingSpaces.Select(s => s.SpaceNumber).ToHashSet();
        var spacesToAdd = new List<ParkingSpace>();
        int counter = 1;

        while (spacesToAdd.Count < request.NumberOfSpaces)
        {
            var spaceNumber = $"{request.Prefix}{counter}";
            if (!existingSpaces.Contains(spaceNumber))
            {
                spacesToAdd.Add(new ParkingSpace
                {
                    Id = Guid.NewGuid(),
                    BuildingId = buildingId,
                    SpaceNumber = spaceNumber,
                    IsOccupied = false
                });
            }
            counter++;
        }

        _context.ParkingSpaces.AddRange(spacesToAdd);
        building.TotalSpaces += spacesToAdd.Count;

        await _context.SaveChangesAsync(ct);
        return true;
    }

    public async Task<IEnumerable<BuildingDto>> GetBuildingsByOwnerAsync(Guid ownerId, CancellationToken ct = default)
    {
        var buildings = await _context.Buildings
            .Include(b => b.ParkingSpaces)
            .Where(b => b.OwnerId == ownerId && b.IsActive)
            .ToListAsync(ct);

        return buildings.Select(MapToDto);
    }

    public async Task<IEnumerable<BuildingDto>> GetAllBuildingsAsync(CancellationToken ct = default)
    {
        var buildings = await _context.Buildings
            .Include(b => b.ParkingSpaces)
            .Where(b => b.IsActive)
            .ToListAsync(ct);

        return buildings.Select(MapToDto);
    }

    public async Task<IEnumerable<ParkingSpaceDto>> GetAvailableSpacesAsync(Guid buildingId, CancellationToken ct = default)
    {
        var spaces = await _context.ParkingSpaces
            .Where(s => s.BuildingId == buildingId && !s.IsOccupied)
            .ToListAsync(ct);

        return spaces.Select(s => new ParkingSpaceDto(
            s.Id,
            s.SpaceNumber,
            s.IsOccupied,
            s.CurrentVehiclePlate,
            s.OccupiedSinceUtc
        ));
    }

    public async Task<BuildingDto?> GetBuildingByIdAsync(Guid id, CancellationToken ct = default)
    {
        var building = await _context.Buildings
            .Include(b => b.ParkingSpaces)
            .FirstOrDefaultAsync(b => b.Id == id && b.IsActive, ct);

        if (building == null)
        {
            return null;
        }

        return MapToDto(building);
    }

    private static BuildingDto MapToDto(Building b)
    {
        var availableSpaces = b.ParkingSpaces?.Count(s => !s.IsOccupied) ?? 0;
        return new BuildingDto(
            b.Id,
            b.Name,
            b.Address,
            b.Location.Latitude,
            b.Location.Longitude,
            b.TotalSpaces,
            availableSpaces,
            b.PricePerHour,
            b.ImageUrl,
            b.OwnerId
        );
    }
}
