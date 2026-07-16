using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;
using ParkingSystem.Application;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.Enums;
using ParkingSystem.Infrastructure;
using ParkingSystem.Infrastructure.Identity;
using ParkingSystem.Infrastructure.Persistence;
using ParkingSystem.API.Hubs;
using ParkingSystem.API.Auth;
using ParkingSystem.API.Middleware;

var builder = WebApplication.CreateBuilder(args);

// ── Services ──────────────────────────────────────────────────────────────────
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSignalR();
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.SetIsOriginAllowed(_ => true)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.AddApiRateLimiter();

builder.Services.AddAuthentication()
    .AddScheme<CameraApiKeyOptions, CameraApiKeyAuthHandler>(CameraApiKeyOptions.SchemeName, null);


// Swagger with JWT auth support
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Parked API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter your JWT token (without 'Bearer ' prefix)."
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

// Clean Architecture layers
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

var app = builder.Build();

// ── Startup tasks ─────────────────────────────────────────────────────────────
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ParkingDbContext>();
    if (db.Database.ProviderName == "Microsoft.EntityFrameworkCore.Sqlite")
    {
        await db.Database.EnsureCreatedAsync();
    }
    else
    {
        await db.Database.MigrateAsync();
    }
}

// Seed Identity roles
await RoleSeeder.SeedAsync(app.Services);

// Seed admin user from configuration / environment variables
await SeedAdminAsync(app.Services, app.Configuration);

// ── Middleware pipeline ───────────────────────────────────────────────────────
app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();

app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();
app.UseCors("AllowAll");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<CameraHub>("/hubs/camera");
app.MapGet("/health", () => Results.Ok(new { status = "Healthy", time = DateTime.UtcNow }));


app.Run();

// ── Admin seeding ─────────────────────────────────────────────────────────────
/// <summary>
/// Seeds the default Admin user from configuration (Admin:Email / Admin:Password).
/// These values can be overridden via environment variables: Admin__Email, Admin__Password.
/// </summary>
static async Task SeedAdminAsync(IServiceProvider services, IConfiguration configuration)
{
    using var scope = services.CreateScope();

    var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
    var db = scope.ServiceProvider.GetRequiredService<ParkingDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();

    var email = configuration["Admin:Email"] ?? "mikyasabebe76@gmail.com";
    var password = configuration["Admin:Password"] ?? "Admin_Parked123!";

    var existingUser = await userManager.FindByEmailAsync(email);
    if (existingUser is not null)
    {
        logger.LogInformation("Admin user already exists: {Email}. Ensuring correct password and role.", email);
        
        // Force reset the password to match configuration
        var token = await userManager.GeneratePasswordResetTokenAsync(existingUser);
        await userManager.ResetPasswordAsync(existingUser, token, password);

        // Ensure Admin role
        if (!await userManager.IsInRoleAsync(existingUser, "Admin"))
        {
            await userManager.AddToRoleAsync(existingUser, "Admin");
        }

        // Ensure DomainUser exists
        var existingDomainUser = await db.DomainUsers.FindAsync(existingUser.Id);
        if (existingDomainUser is null)
        {
            var adminDomainUser = new User
            {
                Id = existingUser.Id,
                FullName = existingUser.FullName,
                Email = existingUser.Email!,
                Phone = existingUser.PhoneNumber ?? string.Empty,
                VehiclePlateNumber = string.Empty,
                WalletBalance = 0m,
                Role = UserRole.Admin
            };
            db.DomainUsers.Add(adminDomainUser);
            await db.SaveChangesAsync();
            logger.LogInformation("Admin user added back to DomainUsers: {Email}", email);
        }

        return;
    }

    // Create the Identity user
    var adminUser = new ApplicationUser
    {
        Id = Guid.NewGuid(),
        UserName = email,
        Email = email,
        EmailConfirmed = true,
        FullName = "System Administrator",
        VehiclePlateNumber = string.Empty,
        WalletBalance = 0m
    };

    var createResult = await userManager.CreateAsync(adminUser, password);
    if (!createResult.Succeeded)
    {
        var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
        logger.LogError("Failed to seed admin user: {Errors}", errors);
        return;
    }

    // Assign Admin role
    await userManager.AddToRoleAsync(adminUser, "Admin");

    // Create the matching domain User entity
    var domainUser = new User
    {
        Id = adminUser.Id,
        FullName = adminUser.FullName,
        Email = adminUser.Email!,
        Phone = string.Empty,
        VehiclePlateNumber = string.Empty,
        WalletBalance = 0m,
        Role = UserRole.Admin
    };
    db.DomainUsers.Add(domainUser);
    await db.SaveChangesAsync();

    logger.LogInformation("Admin user seeded successfully: {Email} ({UserId})", email, adminUser.Id);
}
