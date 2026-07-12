using System.Diagnostics;
using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace ParkingSystem.API.Middleware;

public sealed class RequestLoggingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<RequestLoggingMiddleware> _logger;

    public RequestLoggingMiddleware(RequestDelegate next, ILogger<RequestLoggingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var correlationId = context.Request.Headers["X-Correlation-Id"].FirstOrDefault() 
                            ?? Guid.NewGuid().ToString("N");
        
        context.Response.Headers["X-Correlation-Id"] = correlationId;

        var stopwatch = Stopwatch.StartNew();

        var request = context.Request;
        _logger.LogInformation(
            "[{CorrelationId}] Starting HTTP {Method} {Path} from IP {RemoteIp}",
            correlationId, request.Method, request.Path, context.Connection.RemoteIpAddress);

        try
        {
            await _next(context);
        }
        finally
        {
            stopwatch.Stop();
            var response = context.Response;
            var userId = context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Anonymous";

            _logger.LogInformation(
                "[{CorrelationId}] Finished HTTP {Method} {Path} - Status: {StatusCode} in {ElapsedMs}ms (User: {UserId})",
                correlationId, request.Method, request.Path, response.StatusCode, stopwatch.ElapsedMilliseconds, userId);
        }
    }
}
