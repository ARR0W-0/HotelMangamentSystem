using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Interfaces.Repositories;

public interface IRoomTypeRepository
{
    IReadOnlyList<RoomType> GetAll();
    RoomType? GetById(Guid id);
    void Add(RoomType roomType);
    void Update(RoomType roomType);
    void Delete(Guid id);
}
