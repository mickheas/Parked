using ParkingSystem.Application.Vehicles.Contracts;

namespace ParkingSystem.Application.Vehicles;

public interface IVehicleService
{
    Task<VehicleDto> RegisterVehicleAsync(string licensePlate, Guid userId, CancellationToken cancellationToken);
    Task<VehicleDto> GuardRegisterVehicleAsync(string licensePlate, string phone, Guid guardUserId, CancellationToken cancellationToken);
    Task<VehicleDto> VerifyVehicleAsync(Guid vehicleId, CancellationToken cancellationToken);
    Task<VehicleDto> AddAssociatedDriverAsync(Guid vehicleId, string driverPhone, Guid currentUserId, CancellationToken cancellationToken);
    Task<IEnumerable<VehicleDto>> GetUserVehiclesAsync(Guid userId, CancellationToken cancellationToken);
    Task<VehicleDto> DeactivateVehicleAsync(Guid vehicleId, Guid currentUserId, CancellationToken cancellationToken);
    Task<VehicleDto?> FindVehicleByPlateAsync(string licensePlate, CancellationToken cancellationToken);
}
