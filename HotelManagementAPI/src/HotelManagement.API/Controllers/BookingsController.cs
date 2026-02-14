using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.DTOs.Reservations;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/bookings")]
public class BookingsController : ControllerBase
{
    private readonly IReservationService _reservationService;

    public BookingsController(IReservationService reservationService)
    {
        _reservationService = reservationService;
    }

    [HttpGet]
    public ActionResult<ApiResponse<IReadOnlyList<ReservationDto>>> GetAll()
    {
        var reservations = _reservationService.GetAll();
        return Ok(ApiResponse<IReadOnlyList<ReservationDto>>.Ok(reservations));
    }

    [HttpGet("{id:guid}")]
    public ActionResult<ApiResponse<ReservationDto>> GetById(Guid id)
    {
        var reservation = _reservationService.GetById(id);
        if (reservation == null)
        {
            return NotFound(ApiResponse<ReservationDto>.Fail("Booking not found"));
        }

        return Ok(ApiResponse<ReservationDto>.Ok(reservation));
    }

    [HttpPost]
    public ActionResult<ApiResponse<ReservationDto>> Create([FromBody] CreateReservationRequestDto request)
    {
        try
        {
            var created = _reservationService.Create(request);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<ReservationDto>.Ok(created, "Booking created"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<ReservationDto>.Fail(ex.Message));
        }
    }

    [HttpPatch("{id:guid}")]
    public ActionResult<ApiResponse<ReservationDto>> Update(Guid id, [FromBody] UpdateReservationRequestDto request)
    {
        try
        {
            var updated = _reservationService.Update(id, request);
            if (updated == null)
            {
                return NotFound(ApiResponse<ReservationDto>.Fail("Booking not found"));
            }

            return Ok(ApiResponse<ReservationDto>.Ok(updated, "Booking updated"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<ReservationDto>.Fail(ex.Message));
        }
    }

    [HttpDelete("{id:guid}")]
    public ActionResult<ApiResponse<object>> Delete(Guid id)
    {
        if (!_reservationService.Delete(id))
        {
            return NotFound(ApiResponse<object>.Fail("Booking not found"));
        }

        return Ok(ApiResponse<object>.Ok(default!, "Booking deleted"));
    }
}
