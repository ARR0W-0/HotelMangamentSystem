using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Repositories;

public class SqlRoomTypeRepository : IRoomTypeRepository
{
    private readonly HotelDbContext _db;

    public SqlRoomTypeRepository(HotelDbContext db)
    {
        _db = db;
    }

    public IReadOnlyList<RoomType> GetAll()
    {
        return _db.RoomTypes.AsNoTracking().ToList();
    }

    public RoomType? GetById(Guid id)
    {
        return _db.RoomTypes.AsNoTracking().FirstOrDefault(rt => rt.Id == id);
    }

    public void Add(RoomType roomType)
    {
        _db.RoomTypes.Add(roomType);
        _db.SaveChanges();
    }

    public void Update(RoomType roomType)
    {
        _db.RoomTypes.Update(roomType);
        _db.SaveChanges();
    }

    public void Delete(Guid id)
    {
        var roomType = _db.RoomTypes.Find(id);
        if (roomType != null)
        {
            _db.RoomTypes.Remove(roomType);
            _db.SaveChanges();
        }
    }
}
