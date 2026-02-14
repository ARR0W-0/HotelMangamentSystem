using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.DTOs.Rooms;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/room-types")]
public class RoomTypesController : ControllerBase
{
    private readonly IRoomTypeService _roomTypeService;

    public RoomTypesController(IRoomTypeService roomTypeService)
    {
        _roomTypeService = roomTypeService;
    }

    [HttpGet]
    public ActionResult<ApiResponse<IReadOnlyList<RoomTypeDto>>> GetAll()
    {
        var roomTypes = _roomTypeService.GetAll();
        return Ok(ApiResponse<IReadOnlyList<RoomTypeDto>>.Ok(roomTypes));
    }

    [HttpGet("{id:guid}")]
    public ActionResult<ApiResponse<RoomTypeDto>> GetById(Guid id)
    {
        var roomType = _roomTypeService.GetById(id);
        if (roomType == null)
        {
            return NotFound(ApiResponse<RoomTypeDto>.Fail("Room type not found"));
        }

        return Ok(ApiResponse<RoomTypeDto>.Ok(roomType));
    }

    [HttpPost]
    public ActionResult<ApiResponse<RoomTypeDto>> Create([FromBody] CreateRoomTypeRequestDto request)
    {
        try
        {
            var created = _roomTypeService.Create(request);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<RoomTypeDto>.Ok(created, "Room type created"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<RoomTypeDto>.Fail(ex.Message));
        }
    }

    [HttpPatch("{id:guid}")]
    public ActionResult<ApiResponse<RoomTypeDto>> Update(Guid id, [FromBody] UpdateRoomTypeRequestDto request)
    {
        try
        {
            var updated = _roomTypeService.Update(id, request);
            if (updated == null)
            {
                return NotFound(ApiResponse<RoomTypeDto>.Fail("Room type not found"));
            }

            return Ok(ApiResponse<RoomTypeDto>.Ok(updated, "Room type updated"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<RoomTypeDto>.Fail(ex.Message));
        }
    }

    [HttpDelete("{id:guid}")]
    public ActionResult<ApiResponse<object>> Delete(Guid id)
    {
        try
        {
            _roomTypeService.Delete(id);
            return Ok(ApiResponse<object>.Ok(default!, "Room type deleted"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<object>.Fail(ex.Message));
        }
    }
}
