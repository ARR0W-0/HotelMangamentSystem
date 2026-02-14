using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.MockData;

namespace HotelManagement.Infrastructure.Repositories;

public class InMemoryGuestRepository : IGuestRepository
{
    public IReadOnlyList<Guest> GetAll()
    {
        return MockDataStore.Guests;
    }

    public Guest? GetById(Guid id)
    {
        return MockDataStore.Guests.FirstOrDefault(g => g.Id == id);
    }

    public Guest Add(Guest guest)
    {
        MockDataStore.Guests.Add(guest);
        return guest;
    }

    public Guest Update(Guest guest)
    {
        var index = MockDataStore.Guests.FindIndex(g => g.Id == guest.Id);
        if (index >= 0)
        {
            MockDataStore.Guests[index] = guest;
        }

        return guest;
    }
}
