using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Repositories;

public class SqlRoomRepository : IRoomRepository
{
    private readonly HotelDbContext _db;

    public SqlRoomRepository(HotelDbContext db)
    {
        _db = db;
    }

    public IReadOnlyList<Room> GetAll()
    {
        return _db.Rooms.AsNoTracking().ToList();
    }

    public Room? GetById(Guid id)
    {
        return _db.Rooms.AsNoTracking().FirstOrDefault(r => r.Id == id);
    }

    public Room Add(Room room)
    {
        _db.Rooms.Add(room);
        _db.SaveChanges();
        return room;
    }

    public Room Update(Room room)
    {
        // Always use Find to get a tracked entity (or query if not in context)
        var tracked = _db.Rooms.Find(room.Id);
        if (tracked == null)
        {
            throw new InvalidOperationException($"Room with id {room.Id} not found");
        }

        // Update the tracked entity properties
        tracked.RoomNumber = room.RoomNumber;
        tracked.RoomTypeId = room.RoomTypeId;
        tracked.Floor = room.Floor;
        tracked.BaseRate = room.BaseRate;
        tracked.Status = room.Status;
        
        _db.SaveChanges();
        return tracked;
    }

    public bool Delete(Guid id)
    {
        var room = _db.Rooms.Find(id);
        if (room == null)
        {
            return false;
        }

        try
        {
            _db.Rooms.Remove(room);
            _db.SaveChanges();
            return true;
        }
        catch (DbUpdateException ex)
        {
            // If there are foreign key constraints, throw a more user-friendly error
            throw new InvalidOperationException("Cannot delete room because it has related records (reservations or cleaning tasks). Please remove all related data first.", ex);
        }
    }
}
