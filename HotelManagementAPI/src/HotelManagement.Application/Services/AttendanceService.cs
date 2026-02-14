using System.Linq;
using HotelManagement.Application.DTOs.Attendance;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Services;

public class AttendanceService : IAttendanceService
{
    private readonly IAttendanceRepository _attendanceRepository;
    private readonly IUserRepository _userRepository;

    public AttendanceService(IAttendanceRepository attendanceRepository, IUserRepository userRepository)
    {
        _attendanceRepository = attendanceRepository;
        _userRepository = userRepository;
    }

    public IReadOnlyList<AttendanceRecordDto> GetAttendance(DateOnly? date, DateOnly? start, DateOnly? end, Guid? staffId)
    {
        var (resolvedStart, resolvedEnd) = ResolveDateRange(date, start, end);

        IReadOnlyList<StaffAttendance> records = staffId.HasValue
            ? _attendanceRepository.GetByStaff(staffId.Value, resolvedStart, resolvedEnd)
            : _attendanceRepository.GetByDateRange(resolvedStart, resolvedEnd);

        return records.Select(MapToDto).ToList();
    }

    public IReadOnlyList<AttendanceRecordDto> GetAttendanceForStaff(Guid staffId, DateOnly? start, DateOnly? end)
    {
        var (resolvedStart, resolvedEnd) = ResolveDateRange(null, start, end);
        var records = _attendanceRepository.GetByStaff(staffId, resolvedStart, resolvedEnd);
        return records.Select(MapToDto).ToList();
    }

    public AttendanceRecordDto? GetOpenShift(Guid staffId)
    {
        var open = _attendanceRepository.GetLatestOpenAttendance(staffId);
        return open == null ? null : MapToDto(open);
    }

    public AttendanceRecordDto ClockIn(ClockInRequestDto request)
    {
        var staff = _userRepository.GetById(request.StaffId)
            ?? throw new InvalidOperationException("Staff member not found");

        var clockInTime = EnsureUtc(request.TimestampUtc ?? DateTime.UtcNow);
        var date = DateOnly.FromDateTime(clockInTime);

        if (_attendanceRepository.GetOpenAttendance(staff.Id, date) != null)
        {
            throw new InvalidOperationException("An open shift already exists for this staff member today");
        }

        var record = new StaffAttendance
        {
            Id = Guid.NewGuid(),
            StaffId = staff.Id,
            Date = date,
            ClockInUtc = clockInTime,
            ClockOutUtc = null,
            TotalHours = null,
            Notes = null
        };

        var created = _attendanceRepository.Add(record);
        return MapToDto(created);
    }

    public AttendanceRecordDto ClockOut(ClockOutRequestDto request)
    {
        var staff = _userRepository.GetById(request.StaffId)
            ?? throw new InvalidOperationException("Staff member not found");

        var clockOutTime = EnsureUtc(request.TimestampUtc ?? DateTime.UtcNow);
        var openRecord = _attendanceRepository.GetLatestOpenAttendance(staff.Id)
            ?? throw new InvalidOperationException("No open shift found to clock out");

        if (clockOutTime < openRecord.ClockInUtc)
        {
            throw new InvalidOperationException("Clock-out time cannot be earlier than clock-in time");
        }

        openRecord.ClockOutUtc = clockOutTime;
        openRecord.TotalHours = CalculateTotalHours(openRecord.ClockInUtc, openRecord.ClockOutUtc);

        var updated = _attendanceRepository.Update(openRecord);
        return MapToDto(updated);
    }

    public AttendanceRecordDto? Update(Guid id, UpdateAttendanceRequestDto request)
    {
        var record = _attendanceRepository.GetById(id);
        if (record == null)
        {
            return null;
        }

        if (request.Date.HasValue)
        {
            record.Date = request.Date.Value;
        }

        if (request.ClockInUtc.HasValue)
        {
            record.ClockInUtc = EnsureUtc(request.ClockInUtc.Value);
        }

        if (request.ClockOutUtc.HasValue)
        {
            var normalizedClockOut = EnsureUtc(request.ClockOutUtc.Value);
            if (normalizedClockOut < record.ClockInUtc)
            {
                throw new InvalidOperationException("Clock-out cannot precede clock-in");
            }

            record.ClockOutUtc = normalizedClockOut;
        }

        record.TotalHours = CalculateTotalHours(record.ClockInUtc, record.ClockOutUtc);

        if (!string.IsNullOrWhiteSpace(request.Notes))
        {
            record.Notes = request.Notes!.Trim();
        }

        var updated = _attendanceRepository.Update(record);
        return MapToDto(updated);
    }

    public bool Delete(Guid id)
    {
        return _attendanceRepository.Delete(id);
    }

    public AttendanceSummaryDto GetDailySummary(DateOnly date)
    {
        var records = _attendanceRepository.GetByDateRange(date, date);
        var onDuty = records.Where(r => r.ClockOutUtc == null).Count();
        var completed = records.Count - onDuty;
        var totalHours = records.Sum(r => (double)(r.TotalHours ?? CalculateTotalHours(r.ClockInUtc, r.ClockOutUtc) ?? 0m));

        return new AttendanceSummaryDto
        {
            Date = date.ToString("yyyy-MM-dd"),
            PresentCount = records.Count,
            OnDutyCount = onDuty,
            CompletedCount = completed,
            TotalHoursWorked = Math.Round(totalHours, 2)
        };
    }

    private static AttendanceRecordDto MapToDto(StaffAttendance record)
    {
        return new AttendanceRecordDto
        {
            Id = record.Id,
            StaffId = record.StaffId,
            Date = record.Date.ToString("yyyy-MM-dd"),
            ClockInUtc = record.ClockInUtc,
            ClockOutUtc = record.ClockOutUtc,
            ClockIn = FormatTime(record.ClockInUtc),
            ClockOut = record.ClockOutUtc.HasValue ? FormatTime(record.ClockOutUtc.Value) : null,
            TotalHours = ConvertTotalHours(record.TotalHours, record.ClockInUtc, record.ClockOutUtc),
            Notes = record.Notes
        };
    }

    private static string FormatTime(DateTime utcValue)
    {
        return utcValue.ToLocalTime().ToString("HH:mm");
    }

    private static DateTime EnsureUtc(DateTime value)
    {
        return value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
        };
    }

    private static double? ConvertTotalHours(decimal? storedHours, DateTime clockIn, DateTime? clockOut)
    {
        if (storedHours.HasValue)
        {
            return (double)storedHours.Value;
        }

        var computed = CalculateTotalHours(clockIn, clockOut);
        return computed.HasValue ? (double)computed.Value : null;
    }

    private static decimal? CalculateTotalHours(DateTime clockIn, DateTime? clockOut)
    {
        if (!clockOut.HasValue)
        {
            return null;
        }

        var hours = (decimal)(clockOut.Value - clockIn).TotalHours;
        if (hours < 0)
        {
            return null;
        }

        return Math.Round(hours, 2, MidpointRounding.AwayFromZero);
    }

    private static (DateOnly? Start, DateOnly? End) ResolveDateRange(DateOnly? singleDate, DateOnly? start, DateOnly? end)
    {
        if (singleDate.HasValue)
        {
            return (singleDate, singleDate);
        }

        if (start.HasValue && end.HasValue && end < start)
        {
            throw new InvalidOperationException("End date cannot be earlier than start date");
        }

        if (start.HasValue || end.HasValue)
        {
            return (start, end ?? start);
        }

        return (null, null);
    }
}
