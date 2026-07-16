using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using ParkingSystem.Application.Auth;
using ParkingSystem.Application.Common.Interfaces;
using ParkingSystem.Application.Payments;
using ParkingSystem.Infrastructure.Auth;
using ParkingSystem.Infrastructure.Identity;
using ParkingSystem.Infrastructure.Ocr;
using ParkingSystem.Infrastructure.Persistence;

namespace ParkingSystem.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        // ── Database ──────────────────────────────────────────────────────────
        var provider = configuration["DatabaseProvider"] ?? "SQLite";
        var connectionString = configuration.GetConnectionString("DefaultConnection");

        services.AddDbContext<ParkingDbContext>(options =>
        {
            if (provider.Equals("PostgreSQL", StringComparison.OrdinalIgnoreCase))
            {
                if (string.IsNullOrWhiteSpace(connectionString))
                    throw new InvalidOperationException("Connection string 'DefaultConnection' is not configured.");
                options.UseNpgsql(connectionString);
            }
            else
            {
                options.UseSqlite(connectionString ?? "Data Source=parked.db");
            }
        });

        services.AddScoped<IParkingDbContext>(
            provider => provider.GetRequiredService<ParkingDbContext>());

        // ── ASP.NET Core Identity ─────────────────────────────────────────────
        services
            .AddIdentityCore<ApplicationUser>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
            })
            .AddRoles<IdentityRole<Guid>>()
            .AddEntityFrameworkStores<ParkingDbContext>()
            .AddDefaultTokenProviders();

        // ── JWT Bearer authentication ─────────────────────────────────────────
        var secretKey = configuration["Jwt:SecretKey"]
            ?? throw new InvalidOperationException("JWT SecretKey is not configured.");

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = configuration["Jwt:Issuer"] ?? "ParkedAPI",
                    ValidAudience = configuration["Jwt:Audience"] ?? "ParkedApp",
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(secretKey)),
                    ClockSkew = TimeSpan.FromSeconds(30)
                };
            });

        services.AddAuthorization();

        // ── Auth services ─────────────────────────────────────────────────────
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IIdentityService, IdentityService>();

        // ── OCR services ──────────────────────────────────────────────────────
        services.AddScoped<IOcrService, MockOcrService>();

        // ── Payment services ──────────────────────────────────────────────────
        services.AddScoped<IPaymentService, ParkingSystem.Infrastructure.Payments.MockPaymentService>();

        // ── Image Storage ─────────────────────────────────────────────────────
        services.AddScoped<IImageStorageService, ParkingSystem.Infrastructure.Storage.LocalDiskImageStorageService>();

        // ── In-memory cache (swap for Redis in production) ────────────────────
        services.AddDistributedMemoryCache();

        return services;
    }
}

