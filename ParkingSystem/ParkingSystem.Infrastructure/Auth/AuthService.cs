using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ParkingSystem.Application.Auth;
using ParkingSystem.Application.Auth.Contracts;
using ParkingSystem.Infrastructure.Identity;
using ParkingSystem.Infrastructure.Persistence;
using ParkingSystem.Domain.Entities;
using ParkingSystem.Domain.Enums;

namespace ParkingSystem.Infrastructure.Auth;

/// <summary>
/// Handles user registration, login, and token refresh.
/// Uses ASP.NET Core Identity for credential management and
/// <see cref="JwtTokenService"/> for token generation.
/// </summary>
public sealed class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IOtpService _otpService;
    private readonly ParkingDbContext _db;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AuthService> _logger;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        IJwtTokenService jwtTokenService,
        IOtpService otpService,
        ParkingDbContext db,
        IConfiguration configuration,
        ILogger<AuthService> logger)
    {
        _userManager = userManager;
        _jwtTokenService = jwtTokenService;
        _otpService = otpService;
        _db = db;
        _configuration = configuration;
        _logger = logger;
    }

    // -------------------------------------------------------------------------
    // Register
    // -------------------------------------------------------------------------

    public async Task<AuthResponse> RegisterAsync(
        RegisterRequest request,
        CancellationToken cancellationToken)
    {
        // 1. Validate phone format
        if (!PhoneNumberValidator.IsValid(request.Phone))
            throw new InvalidOperationException($"Phone number '{request.Phone}' is not in a valid format.");

        // 2. Validate plate format: {Code}|{Region}|{Serial}  e.g. "2|AA|B01243"
        if (!PlateNumberValidator.IsValid(request.VehiclePlateNumber))
            throw new InvalidOperationException(
                $"Vehicle plate '{request.VehiclePlateNumber}' must follow the format: {{Code}}|{{Region}}|{{Serial}} (e.g. 2|AA|B01243).");

        // 3. Verify the OTP the caller received on their phone
        var otpValid = await _otpService.VerifyOtpAsync(request.Phone, request.OtpCode, cancellationToken);
        if (!otpValid)
            throw new InvalidOperationException("The OTP code is invalid or has expired. Please request a new code.");

        // 4. Check for duplicate email / phone
        var existingByEmail = await _userManager.FindByEmailAsync(request.Email);
        if (existingByEmail is not null)
            throw new InvalidOperationException("An account with this email address already exists.");

        var existingByPhone = await _userManager.Users
            .FirstOrDefaultAsync(u => u.PhoneNumber == request.Phone, cancellationToken);
        if (existingByPhone is not null)
            throw new InvalidOperationException("An account with this phone number already exists.");

        // 5. Create the Identity user
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = request.Email,
            Email = request.Email,
            PhoneNumber = request.Phone,
            PhoneNumberConfirmed = true,   // confirmed via OTP above
            FullName = request.FullName,
            VehiclePlateNumber = PlateNumberValidator.Normalise(request.VehiclePlateNumber),
            WalletBalance = 0m
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Registration failed: {errors}");
        }

        // 6. Assign the Driver role (role must exist — seeded at startup)
        await _userManager.AddToRoleAsync(user, "Driver");

        var domainUser = new User
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email!,
            Phone = user.PhoneNumber!,
            VehiclePlateNumber = user.VehiclePlateNumber,
            WalletBalance = user.WalletBalance,
            Role = UserRole.User
        };
        _db.DomainUsers.Add(domainUser);

        // Also create the vehicle entity
        var vehicle = new Vehicle
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            LicensePlate = user.VehiclePlateNumber,
            IsActive = true,
            IsVerified = false, // Verification by guard needed
            RegisteredAt = DateTime.UtcNow
        };
        _db.Vehicles.Add(vehicle);

        // We should save changes here so that they are persisted, but we might have issues if we do that before tokens are issued, wait, there is no db.SaveChanges anywhere in the original code? 
        // Let's look closely, actually wait, the original code had:
        // _db.DomainUsers.Add(domainUser);
        // But no db.SaveChangesAsync()? Let's check.

        _logger.LogInformation("New user registered and domain entity created: {UserId} ({Email})", user.Id, user.Email);

        // 7. Issue tokens
        return await IssueTokensAsync(user, cancellationToken);
    }

    // -------------------------------------------------------------------------
    // Login (Driver — default)
    // -------------------------------------------------------------------------

    public Task<AuthResponse> LoginAsync(
        LoginRequest request,
        CancellationToken cancellationToken)
        => LoginWithRoleAsync(request, "Driver", cancellationToken);

    // -------------------------------------------------------------------------
    // Login with explicit role check
    // -------------------------------------------------------------------------

    public async Task<AuthResponse> LoginWithRoleAsync(
        LoginRequest request,
        string requiredRole,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByEmailAsync(request.Email)
            ?? throw new InvalidOperationException("Invalid email or password.");

        var passwordValid = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!passwordValid)
            throw new InvalidOperationException("Invalid email or password.");

        var isInRole = await _userManager.IsInRoleAsync(user, requiredRole);
        if (!isInRole)
            throw new InvalidOperationException(
                $"Access denied. This login endpoint is for {requiredRole} accounts only.");

        _logger.LogInformation("{Role} logged in: {UserId}", requiredRole, user.Id);

        return await IssueTokensAsync(user, cancellationToken);
    }

    // -------------------------------------------------------------------------
    // Refresh
    // -------------------------------------------------------------------------

    public async Task<AuthResponse> RefreshAsync(
        RefreshTokenRequest request,
        CancellationToken cancellationToken)
    {
        var stored = await _db.RefreshTokens
            .FirstOrDefaultAsync(t => t.Token == request.RefreshToken, cancellationToken)
            ?? throw new InvalidOperationException("Refresh token not found.");

        if (!stored.IsActive)
            throw new InvalidOperationException("Refresh token is expired or has already been revoked.");

        // Revoke the old token
        stored.RevokedAtUtc = DateTime.UtcNow;

        var user = await _userManager.FindByIdAsync(stored.UserId.ToString())
            ?? throw new InvalidOperationException("User associated with this token no longer exists.");

        _logger.LogInformation("Token refreshed for user: {UserId}", user.Id);

        // Issue a new pair — SaveChanges is called inside IssueTokensAsync
        return await IssueTokensAsync(user, cancellationToken);
    }

    // -------------------------------------------------------------------------
    // Register Building Owner (self-registration with OTP)
    // -------------------------------------------------------------------------

    public async Task<AuthResponse> RegisterOwnerAsync(
        RegisterOwnerRequest request,
        CancellationToken cancellationToken)
    {
        await ValidateOtpAndDuplicatesAsync(request.Phone, request.Email, request.OtpCode, cancellationToken);

        return await CreateUserWithRoleAsync(
            request.FullName, request.Email, request.Phone, request.Password,
            "BuildingOwner", UserRole.BuildingOwner, vehiclePlate: string.Empty, cancellationToken);
    }

    // -------------------------------------------------------------------------
    // Register Guard (self-registration with OTP)
    // -------------------------------------------------------------------------

    public async Task<AuthResponse> RegisterGuardAsync(
        RegisterGuardRequest request,
        CancellationToken cancellationToken)
    {
        await ValidateOtpAndDuplicatesAsync(request.Phone, request.Email, request.OtpCode, cancellationToken);

        return await CreateUserWithRoleAsync(
            request.FullName, request.Email, request.Phone, request.Password,
            "Guard", UserRole.SecurityGuard, vehiclePlate: string.Empty, cancellationToken);
    }

    // -------------------------------------------------------------------------
    // Create Guard (Admin-only, no OTP required)
    // -------------------------------------------------------------------------

    public async Task<AuthResponse> CreateGuardAsync(
        CreateGuardRequest request,
        CancellationToken cancellationToken)
    {
        // Validate phone format
        if (!PhoneNumberValidator.IsValid(request.Phone))
            throw new InvalidOperationException($"Phone number '{request.Phone}' is not in a valid format.");

        // Check for duplicates (no OTP needed — admin vouches)
        var existingByEmail = await _userManager.FindByEmailAsync(request.Email);
        if (existingByEmail is not null)
            throw new InvalidOperationException("An account with this email address already exists.");

        var existingByPhone = await _userManager.Users
            .FirstOrDefaultAsync(u => u.PhoneNumber == request.Phone, cancellationToken);
        if (existingByPhone is not null)
            throw new InvalidOperationException("An account with this phone number already exists.");

        return await CreateUserWithRoleAsync(
            request.FullName, request.Email, request.Phone, request.Password,
            "Guard", UserRole.SecurityGuard, vehiclePlate: string.Empty, cancellationToken);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /// <summary>
    /// Validates phone format, OTP, and checks for duplicate email/phone.
    /// Shared by driver, owner, and guard self-registration flows.
    /// </summary>
    private async Task ValidateOtpAndDuplicatesAsync(
        string phone, string email, string otpCode, CancellationToken cancellationToken)
    {
        if (!PhoneNumberValidator.IsValid(phone))
            throw new InvalidOperationException($"Phone number '{phone}' is not in a valid format.");

        var otpValid = await _otpService.VerifyOtpAsync(phone, otpCode, cancellationToken);
        if (!otpValid)
            throw new InvalidOperationException("The OTP code is invalid or has expired. Please request a new code.");

        var existingByEmail = await _userManager.FindByEmailAsync(email);
        if (existingByEmail is not null)
            throw new InvalidOperationException("An account with this email address already exists.");

        var existingByPhone = await _userManager.Users
            .FirstOrDefaultAsync(u => u.PhoneNumber == phone, cancellationToken);
        if (existingByPhone is not null)
            throw new InvalidOperationException("An account with this phone number already exists.");
    }

    /// <summary>
    /// Creates an Identity user + matching domain User entity and issues JWT tokens.
    /// </summary>
    private async Task<AuthResponse> CreateUserWithRoleAsync(
        string fullName, string email, string phone, string password,
        string identityRole, UserRole domainRole, string vehiclePlate,
        CancellationToken cancellationToken)
    {
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = email,
            Email = email,
            PhoneNumber = phone,
            PhoneNumberConfirmed = true,
            FullName = fullName,
            VehiclePlateNumber = vehiclePlate,
            WalletBalance = 0m
        };

        var createResult = await _userManager.CreateAsync(user, password);
        if (!createResult.Succeeded)
        {
            var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Registration failed: {errors}");
        }

        await _userManager.AddToRoleAsync(user, identityRole);

        var domainUser = new User
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email!,
            Phone = user.PhoneNumber!,
            VehiclePlateNumber = user.VehiclePlateNumber,
            WalletBalance = user.WalletBalance,
            Role = domainRole
        };
        _db.DomainUsers.Add(domainUser);

        _logger.LogInformation("New {Role} registered: {UserId} ({Email})", identityRole, user.Id, user.Email);

        return await IssueTokensAsync(user, cancellationToken);
    }

    private async Task<AuthResponse> IssueTokensAsync(
        ApplicationUser user,
        CancellationToken cancellationToken)
    {
        // Build claims
        var roles = await _userManager.GetRolesAsync(user);
        var claims = BuildClaims(user, roles);

        // Access token
        var (accessToken, accessExpiry) = _jwtTokenService.CreateAccessToken(claims);

        // Refresh token
        var refreshTokenString = _jwtTokenService.GenerateRefreshToken();
        var refreshExpiryDays = int.TryParse(
            _configuration["Jwt:RefreshTokenExpiryDays"], out var days) ? days : 30;

        var refreshToken = new RefreshToken
        {
            Token = refreshTokenString,
            UserId = user.Id,
            ExpiresAtUtc = DateTime.UtcNow.AddDays(refreshExpiryDays)
        };

        _db.RefreshTokens.Add(refreshToken);
        await _db.SaveChangesAsync(cancellationToken);

        return new AuthResponse(
            AccessToken: accessToken,
            AccessTokenExpiresAtUtc: accessExpiry,
            RefreshToken: refreshTokenString,
            RefreshTokenExpiresAtUtc: refreshToken.ExpiresAtUtc);
    }

    private static IEnumerable<Claim> BuildClaims(ApplicationUser user, IList<string> roles)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Email, user.Email!),
            new(ClaimTypes.Name, user.FullName),
            new("phone", user.PhoneNumber ?? string.Empty)
        };

        foreach (var role in roles)
            claims.Add(new Claim(ClaimTypes.Role, role));

        return claims;
    }
}
