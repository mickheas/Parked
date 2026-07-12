using Microsoft.Extensions.DependencyInjection;
using ParkingSystem.Application.Auth;
using ParkingSystem.Application.Buildings;
using ParkingSystem.Application.Cameras;
using ParkingSystem.Application.Search;
using ParkingSystem.Application.Vehicles;
using ParkingSystem.Application.Sessions;


namespace ParkingSystem.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddHttpClient<ILocationSearchService, LocationSearchService>(client =>
        {
            // OpenStreetMap Nominatim terms require a custom User-Agent.
            client.DefaultRequestHeaders.UserAgent.ParseAdd("ParkedParkingSystem/1.0 (support@parkedapp.com)");
        });

        services.AddScoped<IBuildingService, BuildingService>();
        services.AddScoped<IVehicleService, VehicleService>();
        services.AddScoped<ICameraService, CameraService>();
        services.AddScoped<ICameraEventProcessor, CameraEventProcessor>();
        services.AddScoped<ISessionService, SessionService>();
        services.AddScoped<IPricingCalculator, PricingCalculator>();

        // OTP — swap MockOtpService for a real SMS provider in production.
        services.AddScoped<IOtpService, MockOtpService>();

        // MediatR Configuration
        services.AddMediatR(cfg => cfg.RegisterServicesFromAssembly(typeof(DependencyInjection).Assembly));

        return services;
    }
}