using Microsoft.EntityFrameworkCore;
using ParkingSystem.Domain.Entities;

namespace ParkingSystem.Application.Common.Interfaces;

public interface IParkingDbContext
{
    DbSet<Building> Buildings { get; }
    DbSet<ParkingSpace> ParkingSpaces { get; }
    DbSet<Vehicle> Vehicles { get; }
    DbSet<Camera> Cameras { get; }
    DbSet<ParkingSession> ParkingSessions { get; }
    DbSet<Receipt> Receipts { get; }
    DbSet<PaymentAccount> PaymentAccounts { get; }
    DbSet<PendingPayment> PendingPayments { get; }
    DbSet<Transaction> Transactions { get; }
    DbSet<User> DomainUsers { get; }
    DbSet<VehicleDriver> VehicleDrivers { get; }
    DbSet<Detection> Detections { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
