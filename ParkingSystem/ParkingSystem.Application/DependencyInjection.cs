using Microsoft.Extensions.DependencyInjection;
using ParkingSystem.Application.Search;

namespace ParkingSystem.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<ILocationSearchService, LocationSearchService>();
        
        return services;
    }
}