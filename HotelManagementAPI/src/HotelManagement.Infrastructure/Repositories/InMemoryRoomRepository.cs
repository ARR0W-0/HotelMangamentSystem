using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.MockData;

namespace HotelManagement.Infrastructure.Repositories;

public class InMemoryRoomRepository : IRoomRepository
{
    public IReadOnlyList<Room> GetAll()
    {
        return MockDataStore.Rooms;
    }

    public Room? GetById(Guid id)
    {
        return MockDataStore.Rooms.FirstOrDefault(r => r.Id == id);
    }

    public Room Add(Room room)
    {
        MockDataStore.Rooms.Add(room);
        return room;
    }

    public Room Update(Room room)
    {
        var index = MockDataStore.Rooms.FindIndex(r => r.Id == room.Id);
        if (index >= 0)
        {
            MockDataStore.Rooms[index] = room;
        }

        return room;
    }

    public bool Delete(Guid id)
    {
        var removed = MockDataStore.Rooms.RemoveAll(r => r.Id == id);
        return removed > 0;
    }
}
