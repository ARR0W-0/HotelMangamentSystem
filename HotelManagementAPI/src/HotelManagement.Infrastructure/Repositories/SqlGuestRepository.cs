using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Repositories;

public class SqlGuestRepository : IGuestRepository
{
    private readonly HotelDbContext _db;

    public SqlGuestRepository(HotelDbContext db)
    {
        _db = db;
    }

    public IReadOnlyList<Guest> GetAll()
    {
        return _db.Guests.AsNoTracking().ToList();
    }

    public Guest? GetById(Guid id)
    {
        return _db.Guests.AsNoTracking().FirstOrDefault(g => g.Id == id);
    }

    public Guest Add(Guest guest)
    {
        _db.Guests.Add(guest);
        _db.SaveChanges();
        return guest;
    }

    public Guest Update(Guest guest)
    {
        _db.Guests.Update(guest);
        _db.SaveChanges();
        return guest;
    }
}
