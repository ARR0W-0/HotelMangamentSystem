using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Interfaces.Repositories;

public interface IRoomRepository
{
    IReadOnlyList<Room> GetAll();
    Room? GetById(Guid id);
    Room Add(Room room);
    Room Update(Room room);
    bool Delete(Guid id);
}
