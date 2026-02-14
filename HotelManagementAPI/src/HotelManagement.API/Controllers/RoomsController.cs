using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.DTOs.Rooms;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/rooms")]
public class RoomsController : ControllerBase
{
    private readonly IRoomService _roomService;

    public RoomsController(IRoomService roomService)
    {
        _roomService = roomService;
    }

    [HttpGet]
    public ActionResult<ApiResponse<IReadOnlyList<RoomDto>>> GetAll([FromQuery] DateTime? since)
    {
        var rooms = _roomService.GetAll();
        
        // If 'since' parameter is provided, filter rooms that might have changed
        // This is a simple implementation - in production, you'd track last modified timestamps
        if (since.HasValue)
        {
            // For now, return all rooms. In a production system, you'd filter by LastModifiedUtc
            // This allows clients to implement incremental updates
        }
        
        return Ok(ApiResponse<IReadOnlyList<RoomDto>>.Ok(rooms));
    }

    [HttpGet("{id:guid}")]
    public ActionResult<ApiResponse<RoomDto>> GetById(Guid id)
    {
        var room = _roomService.GetById(id);
        if (room == null)
        {
            return NotFound(ApiResponse<RoomDto>.Fail("Room not found"));
        }

        return Ok(ApiResponse<RoomDto>.Ok(room));
    }

    [HttpPost]
    public ActionResult<ApiResponse<RoomDto>> Create([FromBody] CreateRoomRequestDto request)
    {
        try
        {
            var created = _roomService.Create(request);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<RoomDto>.Ok(created, "Room created"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<RoomDto>.Fail(ex.Message));
        }
    }

    [HttpPatch("{id:guid}")]
    public ActionResult<ApiResponse<RoomDto>> Update(Guid id, [FromBody] UpdateRoomRequestDto request)
    {
        try
        {
            var updated = _roomService.Update(id, request);
            if (updated == null)
            {
                return NotFound(ApiResponse<RoomDto>.Fail("Room not found"));
            }

            return Ok(ApiResponse<RoomDto>.Ok(updated, "Room updated"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<RoomDto>.Fail(ex.Message));
        }
    }

    [HttpDelete("{id:guid}")]
    public ActionResult<ApiResponse<object>> Delete(Guid id)
    {
        try
        {
            if (!_roomService.Delete(id))
            {
                return NotFound(ApiResponse<object>.Fail("Room not found"));
            }

            return Ok(ApiResponse<object>.Ok(default!, "Room deleted"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<object>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<object>.Fail($"Unable to delete room: {ex.Message}"));
        }
    }
}
