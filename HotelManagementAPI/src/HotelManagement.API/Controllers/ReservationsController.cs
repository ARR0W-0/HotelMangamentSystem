using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.DTOs.Reservations;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/reservations")]
public class ReservationsController : ControllerBase
{
    private readonly IReservationService _reservationService;

    public ReservationsController(IReservationService reservationService)
    {
        _reservationService = reservationService;
    }

    [HttpPatch("{id:guid}")]
    public ActionResult<ApiResponse<ReservationDto>> Update(Guid id, [FromBody] UpdateReservationRequestDto request)
    {
        try
        {
            var updated = _reservationService.Update(id, request);
            if (updated == null)
            {
                return NotFound(ApiResponse<ReservationDto>.Fail("Reservation not found"));
            }

            return Ok(ApiResponse<ReservationDto>.Ok(updated, "Reservation updated"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<ReservationDto>.Fail(ex.Message));
        }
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
            return NotFound(ApiResponse<ReservationDto>.Fail("Reservation not found"));
        }

        return Ok(ApiResponse<ReservationDto>.Ok(reservation));
    }

    [HttpPost]
    public ActionResult<ApiResponse<ReservationDto>> Create([FromBody] CreateReservationRequestDto request)
    {
        try
        {
            var created = _reservationService.Create(request);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<ReservationDto>.Ok(created, "Reservation created"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<ReservationDto>.Fail(ex.Message));
        }
    }

    [HttpDelete("{id:guid}")]
    public ActionResult<ApiResponse<object>> Delete(Guid id)
    {
        try
        {
            if (!_reservationService.Delete(id))
            {
                return NotFound(ApiResponse<object>.Fail("Reservation not found"));
            }

            return Ok(ApiResponse<object>.Ok(default!, "Reservation deleted"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<object>.Fail(ex.Message));
        }
    }

    [HttpPost("{id:guid}/cancel")]
    public ActionResult<ApiResponse<ReservationDto>> Cancel(Guid id)
    {
        var reservation = _reservationService.GetById(id);
        if (reservation == null)
        {
            return NotFound(ApiResponse<ReservationDto>.Fail("Reservation not found"));
        }

        try
        {
            var cancelled = _reservationService.Cancel(id);
            return Ok(ApiResponse<ReservationDto>.Ok(cancelled!, "Reservation cancelled"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<ReservationDto>.Fail(ex.Message));
        }
    }
}
