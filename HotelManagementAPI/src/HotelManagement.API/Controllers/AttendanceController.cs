using System;
using HotelManagement.Application.DTOs.Attendance;
using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/attendance")]
public class AttendanceController : ControllerBase
{
    private readonly IAttendanceService _attendanceService;

    public AttendanceController(IAttendanceService attendanceService)
    {
        _attendanceService = attendanceService;
    }

    [HttpGet]
    public ActionResult<ApiResponse<IReadOnlyList<AttendanceRecordDto>>> GetAttendance([FromQuery] string? date, [FromQuery] string? from, [FromQuery] string? to, [FromQuery] Guid? staffId)
    {
        try
        {
            var parsedDate = TryParseDateOnly(date);
            var parsedFrom = TryParseDateOnly(from);
            var parsedTo = TryParseDateOnly(to);

            var records = _attendanceService.GetAttendance(parsedDate, parsedFrom, parsedTo, staffId);
            return Ok(ApiResponse<IReadOnlyList<AttendanceRecordDto>>.Ok(records));
        }
        catch (FormatException ex)
        {
            return BadRequest(ApiResponse<IReadOnlyList<AttendanceRecordDto>>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<IReadOnlyList<AttendanceRecordDto>>.Fail($"Failed to load attendance records: {ex.Message}"));
        }
    }

    [HttpGet("me")]
    public ActionResult<ApiResponse<IReadOnlyList<AttendanceRecordDto>>> GetMyAttendance([FromQuery] Guid staffId, [FromQuery] string? from, [FromQuery] string? to)
    {
        try
        {
            if (staffId == Guid.Empty)
            {
                return BadRequest(ApiResponse<IReadOnlyList<AttendanceRecordDto>>.Fail("staffId is required"));
            }

            var parsedFrom = TryParseDateOnly(from);
            var parsedTo = TryParseDateOnly(to);
            var records = _attendanceService.GetAttendanceForStaff(staffId, parsedFrom, parsedTo);
            return Ok(ApiResponse<IReadOnlyList<AttendanceRecordDto>>.Ok(records));
        }
        catch (FormatException ex)
        {
            return BadRequest(ApiResponse<IReadOnlyList<AttendanceRecordDto>>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<IReadOnlyList<AttendanceRecordDto>>.Fail($"Failed to load attendance records: {ex.Message}"));
        }
    }

    [HttpGet("open")]
    public ActionResult<ApiResponse<AttendanceRecordDto?>> GetOpenShift([FromQuery] Guid staffId)
    {
        try
        {
            if (staffId == Guid.Empty)
            {
                return BadRequest(ApiResponse<AttendanceRecordDto?>.Fail("staffId is required"));
            }

            var open = _attendanceService.GetOpenShift(staffId);
            return Ok(ApiResponse<AttendanceRecordDto?>.Ok(open));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<AttendanceRecordDto?>.Fail($"Failed to load open shift: {ex.Message}"));
        }
    }

    [HttpGet("summary")]
    public ActionResult<ApiResponse<AttendanceSummaryDto>> GetDailySummary([FromQuery] string date)
    {
        try
        {
            var parsedDate = TryParseDateOnly(date) ?? throw new FormatException("date is required (yyyy-MM-dd)");
            var summary = _attendanceService.GetDailySummary(parsedDate);
            return Ok(ApiResponse<AttendanceSummaryDto>.Ok(summary));
        }
        catch (FormatException ex)
        {
            return BadRequest(ApiResponse<AttendanceSummaryDto>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<AttendanceSummaryDto>.Fail($"Failed to load attendance summary: {ex.Message}"));
        }
    }

    [HttpPost("clock-in")]
    public ActionResult<ApiResponse<AttendanceRecordDto>> ClockIn([FromBody] ClockInRequestDto request)
    {
        try
        {
            if (request.StaffId == Guid.Empty)
            {
                return BadRequest(ApiResponse<AttendanceRecordDto>.Fail("StaffId is required"));
            }

            var record = _attendanceService.ClockIn(request);
            return Ok(ApiResponse<AttendanceRecordDto>.Ok(record, "Clock-in recorded"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<AttendanceRecordDto>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<AttendanceRecordDto>.Fail($"Failed to clock in: {ex.Message}"));
        }
    }

    [HttpPost("clock-out")]
    public ActionResult<ApiResponse<AttendanceRecordDto>> ClockOut([FromBody] ClockOutRequestDto request)
    {
        try
        {
            if (request.StaffId == Guid.Empty)
            {
                return BadRequest(ApiResponse<AttendanceRecordDto>.Fail("StaffId is required"));
            }

            var record = _attendanceService.ClockOut(request);
            return Ok(ApiResponse<AttendanceRecordDto>.Ok(record, "Clock-out recorded"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<AttendanceRecordDto>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<AttendanceRecordDto>.Fail($"Failed to clock out: {ex.Message}"));
        }
    }

    [HttpPatch("{id:guid}")]
    public ActionResult<ApiResponse<AttendanceRecordDto>> Update(Guid id, [FromBody] UpdateAttendanceRequestDto request)
    {
        try
        {
            var updated = _attendanceService.Update(id, request);
            if (updated == null)
            {
                return NotFound(ApiResponse<AttendanceRecordDto>.Fail("Attendance record not found"));
            }

            return Ok(ApiResponse<AttendanceRecordDto>.Ok(updated, "Attendance record updated"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<AttendanceRecordDto>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<AttendanceRecordDto>.Fail($"Failed to update attendance record: {ex.Message}"));
        }
    }

    [HttpDelete("{id:guid}")]
    public ActionResult<ApiResponse<string>> Delete(Guid id)
    {
        try
        {
            var deleted = _attendanceService.Delete(id);
            if (!deleted)
            {
                return NotFound(ApiResponse<string>.Fail("Attendance record not found"));
            }

            return Ok(ApiResponse<string>.Ok(string.Empty, "Attendance record deleted"));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<string>.Fail($"Failed to delete attendance record: {ex.Message}"));
        }
    }

    private static DateOnly? TryParseDateOnly(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        if (DateOnly.TryParse(value, out var parsed))
        {
            return parsed;
        }

        throw new FormatException($"Invalid date format '{value}'. Expected yyyy-MM-dd.");
    }
}
