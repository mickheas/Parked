using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using ParkingSystem.Application.Sessions;
using ParkingSystem.Application.Sessions.Contracts;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[Produces("application/json")]
public sealed class SessionsController : ControllerBase
{
    private readonly ISessionService _sessionService;

    public SessionsController(ISessionService sessionService)
    {
        _sessionService = sessionService;
    }

    /// <summary>
    /// Gets all active parking sessions for the authenticated user.
    /// </summary>
    [HttpGet("active")]
    [ProducesResponseType(typeof(IEnumerable<SessionDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetActive(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var sessions = await _sessionService.GetActiveSessionsAsync(userId, ct);
        return Ok(sessions);
    }

    /// <summary>
    /// Gets paginated completed parking session history for the authenticated user.
    /// </summary>
    [HttpGet("history")]
    [ProducesResponseType(typeof(IEnumerable<SessionDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHistory(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken ct = default)
    {
        if (page < 1 || pageSize < 1)
        {
            return BadRequest(new { error = "Page and pageSize parameters must be positive integers." });
        }

        var userId = GetCurrentUserId();
        var history = await _sessionService.GetSessionHistoryAsync(userId, page, pageSize, ct);
        return Ok(history);
    }

    /// <summary>
    /// Gets the details of a specific parking session by ID.
    /// </summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(SessionDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetById(Guid id, CancellationToken ct)
    {
        var session = await _sessionService.GetSessionByIdAsync(id, ct);
        if (session == null)
        {
            return NotFound(new { error = $"Session with ID {id} not found." });
        }

        var userId = GetCurrentUserId();
        // Check permissions: only the session owner or admin can view detail
        if (session.UserId != userId && !User.IsInRole("Admin"))
        {
            return Forbid();
        }

        return Ok(session);
    }

    private Guid GetCurrentUserId()
    {
        var idStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(idStr, out var userId))
        {
            throw new InvalidOperationException("User is not authenticated or user ID is invalid.");
        }
        return userId;
    }
}
