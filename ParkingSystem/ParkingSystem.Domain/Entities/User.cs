using ParkingSystem.Domain.Common;
using ParkingSystem.Domain.Enums;

namespace ParkingSystem.Domain.Entities;

public sealed class User : Entity
{
    public Guid Id { get; set; }

    public string FullName { get; set; } = default!;

    public string Email { get; set; } = default!;

    public string Phone { get; set; } = default!;

    public string VehiclePlateNumber { get; set; } = default!;

    public decimal WalletBalance { get; set; }

    public UserRole Role { get; set; }

    public ICollection<Vehicle> Vehicles { get; set; } = new List<Vehicle>();

    public ICollection<PaymentAccount> PaymentAccounts { get; set; } = new List<PaymentAccount>();

    public ICollection<Building> OwnedBuildings { get; set; } = new List<Building>();

    public ICollection<Vehicle> RegisteredVehicles { get; set; } = new List<Vehicle>(); // As guard

    public ICollection<VehicleDriver> AssociatedVehicles { get; set; } = new List<VehicleDriver>();
}
