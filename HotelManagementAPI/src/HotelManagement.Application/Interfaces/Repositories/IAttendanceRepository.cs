using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Interfaces.Repositories;

public interface IAttendanceRepository
{
    IReadOnlyList<StaffAttendance> GetByDateRange(DateOnly? start, DateOnly? end);
    IReadOnlyList<StaffAttendance> GetByStaff(Guid staffId, DateOnly? start, DateOnly? end);
    StaffAttendance? GetById(Guid id);
    StaffAttendance? GetOpenAttendance(Guid staffId, DateOnly date);
    StaffAttendance? GetLatestOpenAttendance(Guid staffId);
    StaffAttendance Add(StaffAttendance record);
    StaffAttendance Update(StaffAttendance record);
    bool Delete(Guid id);
}
