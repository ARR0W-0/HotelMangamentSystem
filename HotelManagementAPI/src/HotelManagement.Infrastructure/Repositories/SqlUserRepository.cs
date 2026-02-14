using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Repositories;

public class SqlUserRepository : IUserRepository
{
    private readonly HotelDbContext _db;

    public SqlUserRepository(HotelDbContext db)
    {
        _db = db;
    }

    public IReadOnlyList<User> GetAll()
    {
        return _db.Users.AsNoTracking().OrderBy(u => u.FullName).ToList();
    }

    public User? GetById(Guid id)
    {
        return _db.Users.AsNoTracking().FirstOrDefault(u => u.Id == id);
    }

    public User? GetByUsername(string username)
    {
        var normalized = username.Trim().ToLower();
        return _db.Users.AsNoTracking().FirstOrDefault(u =>
            u.Username != null && u.Username.ToLower() == normalized);
    }

    public User? GetByEmail(string email)
    {
        var normalized = email.Trim().ToLower();
        return _db.Users.AsNoTracking().FirstOrDefault(u => u.Email.ToLower() == normalized);
    }

    public User Add(User user)
    {
        _db.Users.Add(user);
        _db.SaveChanges();
        return user;
    }

    public User Update(User user)
    {
        _db.Users.Update(user);
        _db.SaveChanges();
        return user;
    }

    public void Delete(Guid id)
    {
        var user = _db.Users.Find(id);
        if (user != null)
        {
            _db.Users.Remove(user);
            _db.SaveChanges();
        }
    }
}
