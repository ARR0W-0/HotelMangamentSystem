using HotelManagement.Application.DTOs.Rooms;

namespace HotelManagement.Application.Interfaces.Services;

public interface IRoomService
{
    IReadOnlyList<RoomDto> GetAll();
    RoomDto? GetById(Guid id);
    RoomDto Create(CreateRoomRequestDto request);
    RoomDto? Update(Guid id, UpdateRoomRequestDto request);
    bool Delete(Guid id);
}
