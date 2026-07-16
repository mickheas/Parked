using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.ValueObjects;
using ParkingSystem.Infrastructure.Identity;

namespace ParkingSystem.Infrastructure.Persistence;

public sealed class ParkingDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>, IParkingDbContext
{
    public ParkingDbContext(DbContextOptions<ParkingDbContext> options) : base(options)
    {
    }

    public DbSet<Building> Buildings => Set<Building>();
    public DbSet<ParkingSpace> ParkingSpaces => Set<ParkingSpace>();
    public DbSet<ParkingSession> ParkingSessions => Set<ParkingSession>();
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Camera> Cameras => Set<Camera>();
    public DbSet<Receipt> Receipts => Set<Receipt>();
    public DbSet<PaymentAccount> PaymentAccounts => Set<PaymentAccount>();
    public DbSet<PendingPayment> PendingPayments => Set<PendingPayment>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<User> DomainUsers => Set<User>();
    public DbSet<VehicleDriver> VehicleDrivers => Set<VehicleDriver>();
    public DbSet<Detection> Detections => Set<Detection>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Detection>(d =>
        {
            d.HasKey(x => x.Id);
            d.Property(x => x.LicensePlate).HasMaxLength(32).IsRequired();
            d.Property(x => x.Type).HasMaxLength(10).IsRequired();
            d.HasOne(x => x.Camera)
                .WithMany()
                .HasForeignKey(x => x.CameraId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Building>(b =>
        {
            b.OwnsOne(x => x.Location, loc =>
            {
                loc.Property(p => p.Latitude).HasColumnType("decimal(9,6)");
                loc.Property(p => p.Longitude).HasColumnType("decimal(9,6)");
            });

            b.Property(x => x.PricePerHour).HasColumnType("decimal(18,2)");
            b.Property(x => x.Address).HasMaxLength(500);
            
            b.HasMany(x => x.ParkingSpaces)
                .WithOne(x => x.Building!)
                .HasForeignKey(x => x.BuildingId);

            b.HasMany(x => x.Cameras)
                .WithOne(x => x.Building!)
                .HasForeignKey(x => x.BuildingId);

            b.HasOne(x => x.Owner)
                .WithMany(u => u.OwnedBuildings)
                .HasForeignKey(x => x.OwnerId);
        });

        builder.Entity<ParkingSpace>(s =>
        {
            s.Property(x => x.SpaceNumber).HasMaxLength(32);
            s.Property(x => x.CurrentVehiclePlate).HasMaxLength(32);
            
            s.HasOne(x => x.Camera)
                .WithOne(x => x.Space!)
                .HasForeignKey<ParkingSpace>(x => x.CameraId)
                .OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<Vehicle>(v =>
        {
            v.Property(x => x.LicensePlate).HasMaxLength(32).IsRequired();
            v.HasIndex(x => x.LicensePlate).IsUnique();

            v.HasOne(x => x.User)
                .WithMany(u => u.Vehicles)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            v.HasOne(x => x.RegisteredByGuard)
                .WithMany(u => u.RegisteredVehicles)
                .HasForeignKey(x => x.RegisteredByGuardId)
                .OnDelete(DeleteBehavior.Restrict);

            v.HasMany(x => x.ParkingSessions)
                .WithOne(x => x.Vehicle!)
                .HasForeignKey(x => x.VehicleId);
        });

        builder.Entity<VehicleDriver>(vd =>
        {
            vd.HasKey(x => new { x.VehicleId, x.DriverId });

            vd.HasOne(x => x.Vehicle)
                .WithMany(v => v.AssociatedDrivers)
                .HasForeignKey(x => x.VehicleId)
                .OnDelete(DeleteBehavior.Restrict);

            vd.HasOne(x => x.Driver)
                .WithMany(u => u.AssociatedVehicles)
                .HasForeignKey(x => x.DriverId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Camera>(c =>
        {
            c.Property(x => x.Name).HasMaxLength(100);
            c.Property(x => x.IpAddress).HasMaxLength(50);
            c.HasIndex(x => x.IpAddress).IsUnique();
        });

        builder.Entity<ParkingSession>(s =>
        {
            s.Property(x => x.TotalAmount).HasColumnType("decimal(18,2)");
            
            s.HasOne(x => x.Space)
                .WithMany()
                .HasForeignKey(x => x.SpaceId)
                .OnDelete(DeleteBehavior.Restrict);

            s.HasOne(x => x.Vehicle)
                .WithMany(x => x.ParkingSessions)
                .HasForeignKey(x => x.VehicleId);

            s.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            s.HasOne(x => x.Receipt)
                .WithOne(x => x.Session!)
                .HasForeignKey<Receipt>(x => x.SessionId);
        });

        builder.Entity<PendingPayment>(p =>
        {
            p.Property(x => x.Amount).HasColumnType("decimal(18,2)");
            p.HasIndex(x => x.Status);
            
            p.HasOne(x => x.Session)
                .WithOne()
                .HasForeignKey<PendingPayment>(x => x.SessionId);

            p.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<PaymentAccount>(pa =>
        {
            pa.Property(x => x.PhoneNumber).HasMaxLength(20);
            pa.HasIndex(x => new { x.UserId, x.Provider, x.IsDefault });

            pa.HasOne(x => x.User)
                .WithMany(u => u.PaymentAccounts)
                .HasForeignKey(x => x.UserId);
        });

        builder.Entity<Receipt>(r =>
        {
            r.Property(x => x.Content).HasMaxLength(1000);
            
            r.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Transaction>(t =>
        {
            t.Property(x => x.Amount).HasColumnType("decimal(18,2)");
            t.Property(x => x.PaymentReference).HasMaxLength(100);
        });

        builder.Entity<RefreshToken>(t =>
        {
            t.Property(x => x.Token).HasMaxLength(512);
            t.HasIndex(x => x.Token).IsUnique();
            t.HasIndex(x => x.UserId);
        });

        builder.Entity<User>(u =>
        {
            u.Property(x => x.FullName).HasMaxLength(200);
            u.Property(x => x.Email).HasMaxLength(256);
            u.Property(x => x.Phone).HasMaxLength(20);
            u.Property(x => x.VehiclePlateNumber).HasMaxLength(32);
            u.Property(x => x.WalletBalance).HasColumnType("decimal(18,2)");
        });

        builder.Entity<ApplicationUser>(u =>
        {
            u.Property(x => x.FullName).HasMaxLength(200);
            u.Property(x => x.VehiclePlateNumber).HasMaxLength(32);
            u.Property(x => x.WalletBalance).HasColumnType("decimal(18,2)");
        });
    }
}
