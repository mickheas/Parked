using Microsoft.AspNetCore.Mvc;
using ParkingSystem.Application.Search;
using ParkingSystem.Application.Search.Contracts;

namespace ParkingSystem.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class SearchController : ControllerBase
{
    private readonly ILocationSearchService _searchService;

    public SearchController(ILocationSearchService searchService)
    {
        _searchService = searchService;
    }

    [HttpGet("nearby")]
    public async Task<ActionResult<IEnumerable<NearbyBuildingDto>>> FindNearby([FromQuery] SearchRequest request, CancellationToken ct)
    {
        var result = await _searchService.FindNearbyParkingAsync(request, ct);
        return Ok(result);
    }

    [HttpGet("suggestion")]
    public async Task<ActionResult<NearbyBuildingDto>> GetSuggestion([FromQuery] SearchRequest request, CancellationToken ct)
    {
        var result = await _searchService.GetBestParkingSuggestionAsync(request, ct);
        if (result == null) return NotFound("No available parking spaces found nearby.");
        return Ok(result);
    }
}
