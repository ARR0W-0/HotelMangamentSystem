using HotelManagement.Application.DTOs.Attendance;

namespace HotelManagement.Application.Interfaces.Services;

public interface IAttendanceService
{
    IReadOnlyList<AttendanceRecordDto> GetAttendance(DateOnly? date, DateOnly? start, DateOnly? end, Guid? staffId);
    IReadOnlyList<AttendanceRecordDto> GetAttendanceForStaff(Guid staffId, DateOnly? start, DateOnly? end);
    AttendanceRecordDto? GetOpenShift(Guid staffId);
    AttendanceRecordDto ClockIn(ClockInRequestDto request);
    AttendanceRecordDto ClockOut(ClockOutRequestDto request);
    AttendanceRecordDto? Update(Guid id, UpdateAttendanceRequestDto request);
    bool Delete(Guid id);
    AttendanceSummaryDto GetDailySummary(DateOnly date);
}
