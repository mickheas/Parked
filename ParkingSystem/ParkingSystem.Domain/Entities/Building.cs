using ParkingSystem.Domain.Common;
using ParkingSystem.Domain.ValueObjects;

namespace ParkingSystem.Domain.Entities;

public sealed class Building : Entity
{
    public Guid Id { get; set; }

    public string Name { get; set; } = default!;

    public GeoLocation Location { get; set; } = new GeoLocation(0, 0);
    
    public string Address { get; set; } = default!;

    public string? ImageUrl { get; set; }

    public int TotalSpaces { get; set; }

    public Guid OwnerId { get; set; }

    public decimal PricePerHour { get; set; }

    public bool IsActive { get; set; } = true;

    public User? Owner { get; set; }

    public ICollection<ParkingSpace> ParkingSpaces { get; set; } = new List<ParkingSpace>();

    public ICollection<Camera> Cameras { get; set; } = new List<Camera>();
}
