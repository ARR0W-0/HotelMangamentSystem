using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Repositories;

public class SqlCleaningTaskRepository : ICleaningTaskRepository
{
    private readonly HotelDbContext _db;

    public SqlCleaningTaskRepository(HotelDbContext db)
    {
        _db = db;
    }

    public IReadOnlyList<CleaningTask> GetAll()
    {
        return _db.CleaningTasks.AsNoTracking().ToList();
    }

    public IReadOnlyList<CleaningTask> GetByHousekeeper(Guid housekeeperId)
    {
        return _db.CleaningTasks
            .AsNoTracking()
            .Where(t => t.HousekeeperId == housekeeperId)
            .ToList();
    }

    public CleaningTask? GetById(Guid id)
    {
        // Use Find() to get a tracked entity for updates
        return _db.CleaningTasks.Find(id);
    }

    public CleaningTask Add(CleaningTask task)
    {
        _db.CleaningTasks.Add(task);
        _db.SaveChanges();
        return task;
    }

    public CleaningTask Update(CleaningTask task)
    {
        // If entity is not tracked, attach it
        var entry = _db.Entry(task);
        if (entry.State == Microsoft.EntityFrameworkCore.EntityState.Detached)
        {
            // Try to find tracked entity first
            var tracked = _db.CleaningTasks.Find(task.Id);
            if (tracked != null)
            {
                // Update tracked entity properties
                tracked.Status = task.Status;
                tracked.Notes = task.Notes;
                tracked.HousekeeperId = task.HousekeeperId;
                tracked.StartedAtUtc = task.StartedAtUtc;
                tracked.CompletedAtUtc = task.CompletedAtUtc;
                _db.SaveChanges();
                return tracked;
            }
            else
            {
                // Entity doesn't exist, attach and mark as modified
                _db.CleaningTasks.Attach(task);
                entry.State = Microsoft.EntityFrameworkCore.EntityState.Modified;
            }
        }
        else
        {
            entry.State = Microsoft.EntityFrameworkCore.EntityState.Modified;
        }
        
        _db.SaveChanges();
        return task;
    }

    public bool Delete(Guid id)
    {
        var task = _db.CleaningTasks.Find(id);
        if (task == null)
        {
            return false;
        }

        _db.CleaningTasks.Remove(task);
        _db.SaveChanges();
        return true;
    }
}


