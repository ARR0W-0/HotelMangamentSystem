using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.MockData;

namespace HotelManagement.Infrastructure.Repositories;

public class InMemoryUserRepository : IUserRepository
{
    public IReadOnlyList<User> GetAll()
    {
        return MockDataStore.Users.ToList();
    }

    public User? GetById(Guid id)
    {
        return MockDataStore.Users.FirstOrDefault(u => u.Id == id);
    }

    public User? GetByUsername(string username)
    {
        return MockDataStore.Users.FirstOrDefault(u =>
            !string.IsNullOrWhiteSpace(u.Username) &&
            string.Equals(u.Username, username, StringComparison.OrdinalIgnoreCase));
    }

    public User? GetByEmail(string email)
    {
        return MockDataStore.Users.FirstOrDefault(u =>
            string.Equals(u.Email, email, StringComparison.OrdinalIgnoreCase));
    }

    public User Add(User user)
    {
        MockDataStore.Users.Add(user);
        return user;
    }

    public User Update(User user)
    {
        var index = MockDataStore.Users.FindIndex(u => u.Id == user.Id);
        if (index >= 0)
        {
            MockDataStore.Users[index] = user;
        }

        return user;
    }

    public void Delete(Guid id)
    {
        var index = MockDataStore.Users.FindIndex(u => u.Id == id);
        if (index >= 0)
        {
            MockDataStore.Users.RemoveAt(index);
        }
    }
}
