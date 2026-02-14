using HotelManagement.Application.DTOs.Rooms;

namespace HotelManagement.Application.Interfaces.Services;

public interface IRoomTypeService
{
    IReadOnlyList<RoomTypeDto> GetAll();
    RoomTypeDto? GetById(Guid id);
    RoomTypeDto Create(CreateRoomTypeRequestDto request);
    RoomTypeDto? Update(Guid id, UpdateRoomTypeRequestDto request);
    void Delete(Guid id);
}
