using System;
using System.Linq;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Repositories;

public class SqlAttendanceRepository : IAttendanceRepository
{
    private readonly HotelDbContext _db;

    public SqlAttendanceRepository(HotelDbContext db)
    {
        _db = db;
    }

    public IReadOnlyList<StaffAttendance> GetByDateRange(DateOnly? start, DateOnly? end)
    {
        var query = _db.StaffAttendances.AsNoTracking().AsQueryable();

        if (start.HasValue)
        {
            query = query.Where(a => a.Date >= start.Value);
        }

        if (end.HasValue)
        {
            query = query.Where(a => a.Date <= end.Value);
        }

        return query
            .OrderByDescending(a => a.Date)
            .ThenBy(a => a.ClockInUtc)
            .ToList();
    }

    public IReadOnlyList<StaffAttendance> GetByStaff(Guid staffId, DateOnly? start, DateOnly? end)
    {
        var query = _db.StaffAttendances.AsNoTracking().Where(a => a.StaffId == staffId);

        if (start.HasValue)
        {
            query = query.Where(a => a.Date >= start.Value);
        }

        if (end.HasValue)
        {
            query = query.Where(a => a.Date <= end.Value);
        }

        return query
            .OrderByDescending(a => a.Date)
            .ThenBy(a => a.ClockInUtc)
            .ToList();
    }

    public StaffAttendance? GetById(Guid id)
    {
        return _db.StaffAttendances.AsNoTracking().FirstOrDefault(a => a.Id == id);
    }

    public StaffAttendance? GetOpenAttendance(Guid staffId, DateOnly date)
    {
        return _db.StaffAttendances
            .FirstOrDefault(a => a.StaffId == staffId && a.Date == date && a.ClockOutUtc == null);
    }

    public StaffAttendance? GetLatestOpenAttendance(Guid staffId)
    {
        return _db.StaffAttendances
            .Where(a => a.StaffId == staffId && a.ClockOutUtc == null)
            .OrderByDescending(a => a.ClockInUtc)
            .FirstOrDefault();
    }

    public StaffAttendance Add(StaffAttendance record)
    {
        _db.StaffAttendances.Add(record);
        _db.SaveChanges();
        return record;
    }

    public StaffAttendance Update(StaffAttendance record)
    {
        _db.StaffAttendances.Update(record);
        _db.SaveChanges();
        return record;
    }

    public bool Delete(Guid id)
    {
        var entity = _db.StaffAttendances.FirstOrDefault(a => a.Id == id);
        if (entity == null)
        {
            return false;
        }

        _db.StaffAttendances.Remove(entity);
        _db.SaveChanges();
        return true;
    }
}
