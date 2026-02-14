using HotelManagement.Application.DTOs.Rooms;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Services;

public class RoomTypeService : IRoomTypeService
{
    private readonly IRoomTypeRepository _roomTypeRepository;

    public RoomTypeService(IRoomTypeRepository roomTypeRepository)
    {
        _roomTypeRepository = roomTypeRepository;
    }

    public IReadOnlyList<RoomTypeDto> GetAll()
    {
        return _roomTypeRepository.GetAll()
            .Select(MapToDto)
            .ToList();
    }

    public RoomTypeDto? GetById(Guid id)
    {
        var roomType = _roomTypeRepository.GetById(id);
        return roomType == null ? null : MapToDto(roomType);
    }

    public RoomTypeDto Create(CreateRoomTypeRequestDto request)
    {
        // Check if name already exists
        var existing = _roomTypeRepository.GetAll()
            .FirstOrDefault(rt => rt.Name.Equals(request.Name, StringComparison.OrdinalIgnoreCase));

        if (existing != null)
        {
            throw new InvalidOperationException($"Room type '{request.Name}' already exists");
        }

        var roomType = new RoomType
        {
            Id = Guid.NewGuid(),
            Name = request.Name,
            Price = request.Price,
            MaxOccupancy = request.MaxOccupancy
        };

        _roomTypeRepository.Add(roomType);
        return MapToDto(roomType);
    }

    public RoomTypeDto? Update(Guid id, UpdateRoomTypeRequestDto request)
    {
        var roomType = _roomTypeRepository.GetById(id);
        if (roomType == null)
        {
            return null;
        }

        // Check if name already exists (excluding current room type)
        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            var existing = _roomTypeRepository.GetAll()
                .FirstOrDefault(rt => rt.Id != id && rt.Name.Equals(request.Name, StringComparison.OrdinalIgnoreCase));

            if (existing != null)
            {
                throw new InvalidOperationException($"Room type '{request.Name}' already exists");
            }

            roomType.Name = request.Name;
        }

        if (request.Price.HasValue)
        {
            roomType.Price = request.Price.Value;
        }

        if (request.MaxOccupancy.HasValue)
        {
            roomType.MaxOccupancy = request.MaxOccupancy.Value;
        }

        _roomTypeRepository.Update(roomType);
        return MapToDto(roomType);
    }

    public void Delete(Guid id)
    {
        var roomType = _roomTypeRepository.GetById(id);
        if (roomType == null)
        {
            throw new InvalidOperationException("Room type not found");
        }

        _roomTypeRepository.Delete(id);
    }

    private static RoomTypeDto MapToDto(RoomType roomType)
    {
        return new RoomTypeDto
        {
            Id = roomType.Id,
            Name = roomType.Name,
            Price = roomType.Price,
            MaxOccupancy = roomType.MaxOccupancy
        };
    }
}
