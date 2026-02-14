using HotelManagement.Application.DTOs.Rooms;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;

namespace HotelManagement.Application.Services;

public class RoomService : IRoomService
{
    private readonly IRoomRepository _roomRepository;
    private readonly IReservationRepository _reservationRepository;

    public RoomService(IRoomRepository roomRepository, IReservationRepository reservationRepository)
    {
        _roomRepository = roomRepository;
        _reservationRepository = reservationRepository;
    }

    public IReadOnlyList<RoomDto> GetAll()
    {
        return _roomRepository.GetAll()
            .Select(MapToDto)
            .ToList();
    }

    public RoomDto? GetById(Guid id)
    {
        var room = _roomRepository.GetById(id);
        return room == null ? null : MapToDto(room);
    }

    public RoomDto Create(CreateRoomRequestDto request)
    {
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomNumber = request.RoomNumber,
            RoomTypeId = request.RoomTypeId,
            Floor = request.Floor,
            Status = RoomStatus.Available,
            BaseRate = request.BaseRate
        };

        var created = _roomRepository.Add(room);
        return MapToDto(created);
    }

    public RoomDto? Update(Guid id, UpdateRoomRequestDto request)
    {
        var room = _roomRepository.GetById(id);
        if (room == null)
        {
            return null;
        }

        if (!string.IsNullOrWhiteSpace(request.RoomNumber))
        {
            room.RoomNumber = request.RoomNumber.Trim();
        }

        if (request.RoomTypeId.HasValue)
        {
            room.RoomTypeId = request.RoomTypeId.Value;
        }

        if (request.Floor.HasValue)
        {
            room.Floor = request.Floor.Value;
        }

        if (request.BaseRate.HasValue)
        {
            room.BaseRate = request.BaseRate.Value;
        }

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            if (!TryParseRoomStatus(request.Status, out var status))
            {
                throw new InvalidOperationException("Invalid room status");
            }

            // Validate status transition
            if (!RoomStatusValidator.IsValidTransition(room.Status, status))
            {
                var message = RoomStatusValidator.GetInvalidTransitionMessage(room.Status, status);
                throw new InvalidOperationException(message);
            }

            room.Status = status;
        }

        var updated = _roomRepository.Update(room);
        return MapToDto(updated);
    }

    public bool Delete(Guid id)
    {
        var room = _roomRepository.GetById(id);
        if (room == null)
        {
            return false;
        }

        // Check if there are any reservations for this room
        var allReservations = _reservationRepository.GetAll()
            .Where(r => r.RoomId == id)
            .ToList();

        if (allReservations.Any())
        {
            // Check for active reservations (not cancelled or checked out)
            var activeReservations = allReservations.Where(r => 
                r.Status != Domain.Enums.ReservationStatus.Cancelled 
                && r.Status != Domain.Enums.ReservationStatus.CheckedOut)
                .ToList();
            
            if (activeReservations.Any())
            {
                throw new InvalidOperationException($"Cannot delete room with {activeReservations.Count} active reservation(s). Please cancel or complete all reservations first.");
            }
            
            // If only historical reservations exist, delete them first to satisfy the foreign key constraint
            var historicalReservations = allReservations.Where(r => 
                r.Status == Domain.Enums.ReservationStatus.Cancelled 
                || r.Status == Domain.Enums.ReservationStatus.CheckedOut)
                .ToList();
            
            foreach (var reservation in historicalReservations)
            {
                _reservationRepository.Delete(reservation.Id);
            }
        }

        // Now delete the room (foreign key constraint should be satisfied)
        return _roomRepository.Delete(id);
    }

    private static RoomDto MapToDto(Room room)
    {
        return new RoomDto
        {
            Id = room.Id,
            RoomNumber = room.RoomNumber,
            RoomTypeId = room.RoomTypeId,
            Floor = room.Floor,
            Status = room.Status.ToString(),
            BaseRate = room.BaseRate
        };
    }

    private static bool TryParseRoomStatus(string status, out RoomStatus parsed)
    {
        var normalized = status.Replace("-", "", StringComparison.OrdinalIgnoreCase);
        return Enum.TryParse(normalized, true, out parsed);
    }
}
