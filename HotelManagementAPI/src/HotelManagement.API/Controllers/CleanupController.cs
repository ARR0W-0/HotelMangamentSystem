using HotelManagement.Application.DTOs.Common;
using HotelManagement.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/admin/cleanup")]
public class CleanupController : ControllerBase
{
    private readonly HotelDbContext _db;

    public CleanupController(HotelDbContext db)
    {
        _db = db;
    }

    [HttpPost("reset-hotel")]
    public ActionResult<ApiResponse<object>> ResetHotel()
    {
        try
        {
            // Delete in order to respect foreign key constraints:
            // 1. Payments (references reservations)
            // 2. Reservations (references rooms and guests)
            // 3. Cleaning tasks (references rooms)
            // 4. Rooms

            // Delete all payments
            var payments = _db.Payments.ToList();
            if (payments.Any())
            {
                _db.Payments.RemoveRange(payments);
                _db.SaveChanges();
            }

            // Delete all reservations
            var reservations = _db.Reservations.ToList();
            if (reservations.Any())
            {
                _db.Reservations.RemoveRange(reservations);
                _db.SaveChanges();
            }

            // Delete all cleaning tasks
            var tasks = _db.CleaningTasks.ToList();
            if (tasks.Any())
            {
                _db.CleaningTasks.RemoveRange(tasks);
                _db.SaveChanges();
            }

            // Delete all rooms
            var rooms = _db.Rooms.ToList();
            if (rooms.Any())
            {
                _db.Rooms.RemoveRange(rooms);
                _db.SaveChanges();
            }

            return Ok(ApiResponse<object>.Ok(default!, "Hotel data reset successfully. All rooms, tasks, and reservations have been deleted."));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<object>.Fail($"Error resetting hotel data: {ex.Message}"));
        }
    }
}

