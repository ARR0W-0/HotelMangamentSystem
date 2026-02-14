using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Interfaces.Repositories;

public interface IUserRepository
{
    IReadOnlyList<User> GetAll();
    User? GetById(Guid id);
    User? GetByUsername(string username);
    User? GetByEmail(string email);
    User Add(User user);
    User Update(User user);
    void Delete(Guid id);
}
