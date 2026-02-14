using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.DTOs.Guests;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/guests")]
public class GuestsController : ControllerBase
{
    private readonly IGuestService _guestService;

    public GuestsController(IGuestService guestService)
    {
        _guestService = guestService;
    }

    [HttpGet]
    public ActionResult<ApiResponse<IReadOnlyList<GuestDto>>> GetAll()
    {
        var guests = _guestService.GetAll();
        return Ok(ApiResponse<IReadOnlyList<GuestDto>>.Ok(guests));
    }

    [HttpGet("{id:guid}")]
    public ActionResult<ApiResponse<GuestDto>> GetById(Guid id)
    {
        var guest = _guestService.GetById(id);
        if (guest == null)
        {
            return NotFound(ApiResponse<GuestDto>.Fail("Guest not found"));
        }

        return Ok(ApiResponse<GuestDto>.Ok(guest));
    }

    [HttpPost]
    public ActionResult<ApiResponse<GuestDto>> Create([FromBody] CreateGuestRequestDto request)
    {
        var created = _guestService.Create(request);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<GuestDto>.Ok(created, "Guest created"));
    }

    [HttpPatch("{id:guid}")]
    public ActionResult<ApiResponse<GuestDto>> Update(Guid id, [FromBody] UpdateGuestRequestDto request)
    {
        var updated = _guestService.Update(id, request);
        if (updated == null)
        {
            return NotFound(ApiResponse<GuestDto>.Fail("Guest not found"));
        }

        return Ok(ApiResponse<GuestDto>.Ok(updated, "Guest updated"));
    }
}
