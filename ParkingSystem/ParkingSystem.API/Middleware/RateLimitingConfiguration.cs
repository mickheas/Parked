using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

namespace ParkingSystem.API.Middleware;

public static class RateLimitingConfiguration
{
    public const string DefaultPolicy = "FixedWindowLimit";
    public const string AuthPolicy = "SlidingWindowAuthLimit";
    public const string CameraPolicy = "ConcurrencyCameraLimit";

    public static IServiceCollection AddApiRateLimiter(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            // 1. General endpoints: Fixed window of 100 requests per 1 minute per IP address
            options.AddPolicy(DefaultPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? context.Request.Headers.Host.ToString(),
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 100,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 10,
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst
                    }));

            // 2. Auth endpoints sliding window to prevent brute force (10 requests per 1 minute per IP)
            options.AddPolicy(AuthPolicy, context =>
                RateLimitPartition.GetSlidingWindowLimiter(
                    partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? context.Request.Headers.Host.ToString(),
                    factory: _ => new SlidingWindowRateLimiterOptions
                    {
                        PermitLimit = 10,
                        Window = TimeSpan.FromMinutes(1),
                        SegmentsPerWindow = 3,
                        QueueLimit = 2,
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst
                    }));

            // 3. Camera ingestion: Concurrency limits (max 50 concurrent requests system-wide)
            options.AddPolicy(CameraPolicy, _ =>
                RateLimitPartition.GetConcurrencyLimiter(
                    partitionKey: "GlobalCameraLimitKey",
                    factory: _ => new ConcurrencyLimiterOptions
                    {
                        PermitLimit = 50,
                        QueueLimit = 5,
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst
                    }));

            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            
            options.OnRejected = async (context, token) =>
            {
                context.HttpContext.Response.ContentType = "application/json";
                await context.HttpContext.Response.WriteAsJsonAsync(new
                {
                    error = "Rate limit exceeded. Please try again later.",
                    traceId = context.HttpContext.TraceIdentifier,
                    timestamp = DateTime.UtcNow
                }, cancellationToken: token);
            };
        });

        return services;
    }
}
