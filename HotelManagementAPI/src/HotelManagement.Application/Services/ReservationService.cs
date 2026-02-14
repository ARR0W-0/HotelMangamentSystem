using HotelManagement.Application.DTOs.Reservations;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;

namespace HotelManagement.Application.Services;

public class ReservationService : IReservationService
{
    private readonly IReservationRepository _reservationRepository;
    private readonly IRoomRepository _roomRepository;
    private readonly ICleaningTaskService _cleaningTaskService;

    public ReservationService(
        IReservationRepository reservationRepository,
        IRoomRepository roomRepository,
        ICleaningTaskService cleaningTaskService)
    {
        _reservationRepository = reservationRepository;
        _roomRepository = roomRepository;
        _cleaningTaskService = cleaningTaskService;
    }

    public IReadOnlyList<ReservationDto> GetAll()
    {
        return _reservationRepository.GetAll()
            .Select(MapToDto)
            .ToList();
    }

    public ReservationDto? GetById(Guid id)
    {
        var reservation = _reservationRepository.GetById(id);
        return reservation == null ? null : MapToDto(reservation);
    }

    public ReservationDto Create(CreateReservationRequestDto request)
    {
        if (request.CheckInDate >= request.CheckOutDate)
        {
            throw new InvalidOperationException("Check-out date must be after check-in date");
        }

        if (_reservationRepository.HasOverlappingReservation(request.RoomId, request.CheckInDate, request.CheckOutDate))
        {
            throw new InvalidOperationException("Room is already booked for the selected dates");
        }

        // Get room to calculate total amount
        var room = _roomRepository.GetById(request.RoomId);
        if (room == null)
        {
            throw new InvalidOperationException("Room not found");
        }

        // Calculate number of nights
        var nights = request.CheckOutDate.DayNumber - request.CheckInDate.DayNumber;
        if (nights <= 0)
        {
            throw new InvalidOperationException("Invalid date range");
        }

        // Calculate total amount
        var totalAmount = room.BaseRate * nights;

        var reservation = new Reservation
        {
            Id = Guid.NewGuid(),
            GuestId = request.GuestId,
            RoomId = request.RoomId,
            CheckInDate = request.CheckInDate,
            CheckOutDate = request.CheckOutDate,
            Adults = request.Adults,
            Children = request.Children,
            Status = ReservationStatus.Confirmed,
            TotalAmount = totalAmount,
            SpecialRequests = request.SpecialRequests
        };

        var created = _reservationRepository.Add(reservation);
        // Do not change the physical room status on future reservations;
        // RoomStatus is used for "right now" (available/occupied/cleaning/maintenance),
        // while reservation-based availability is calculated per date in the UI.
        return MapToDto(created);
    }

    public ReservationDto? Update(Guid id, UpdateReservationRequestDto request)
    {
        var reservation = _reservationRepository.GetById(id);
        if (reservation == null)
        {
            return null;
        }

        var targetRoomId = request.RoomId ?? reservation.RoomId;
        var targetCheckIn = request.CheckInDate ?? reservation.CheckInDate;
        var targetCheckOut = request.CheckOutDate ?? reservation.CheckOutDate;

        if (targetCheckIn >= targetCheckOut)
        {
            throw new InvalidOperationException("Check-out date must be after check-in date");
        }

        if (_reservationRepository.HasOverlappingReservation(targetRoomId, targetCheckIn, targetCheckOut, reservation.Id))
        {
            throw new InvalidOperationException("Room is already booked for the selected dates");
        }

        if (request.GuestId.HasValue)
        {
            reservation.GuestId = request.GuestId.Value;
        }

        if (request.RoomId.HasValue)
        {
            reservation.RoomId = request.RoomId.Value;
        }

        if (request.CheckInDate.HasValue)
        {
            reservation.CheckInDate = request.CheckInDate.Value;
        }

        if (request.CheckOutDate.HasValue)
        {
            reservation.CheckOutDate = request.CheckOutDate.Value;
        }

        if (request.Adults.HasValue)
        {
            reservation.Adults = request.Adults.Value;
        }

        if (request.Children.HasValue)
        {
            reservation.Children = request.Children.Value;
        }

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            if (!TryParseReservationStatus(request.Status, out var status))
            {
                throw new InvalidOperationException("Invalid reservation status");
            }

            var currentStatus = reservation.Status;
            if (status == ReservationStatus.CheckedIn && !IsCheckInWindowOpen(reservation, DateTime.Now))
            {
                throw new InvalidOperationException("Check-in is only allowed within 12 hours of arrival day");
            }

            reservation.Status = status;

            if (status == ReservationStatus.CheckedIn && currentStatus != ReservationStatus.CheckedIn)
            {
                UpdateRoomStatus(reservation.RoomId, RoomStatus.Occupied);
            }
            else if (status == ReservationStatus.CheckedOut && currentStatus != ReservationStatus.CheckedOut)
            {
                // After checkout the room should require cleaning before it can be reserved again.
                UpdateRoomStatus(reservation.RoomId, RoomStatus.Cleaning);
                _cleaningTaskService.CreateCheckoutCleaningTask(reservation.RoomId);
            }
            else if (status == ReservationStatus.Cancelled && currentStatus != ReservationStatus.Cancelled)
            {
                // Cancelled reservations don't change the physical room status;
                // the room may already be available or occupied due to another stay.
            }
        }

        var updated = _reservationRepository.Update(reservation);
        return MapToDto(updated);
    }

    public ReservationDto? Cancel(Guid id)
    {
        var reservation = _reservationRepository.GetById(id);
        if (reservation == null)
        {
            return null;
        }

        if (reservation.Status != ReservationStatus.Confirmed)
        {
            throw new InvalidOperationException("Only confirmed reservations can be cancelled");
        }

        reservation.Status = ReservationStatus.Cancelled;
        UpdateRoomStatus(reservation.RoomId, RoomStatus.Available);

        var updated = _reservationRepository.Update(reservation);
        return MapToDto(updated);
    }

    private static ReservationDto MapToDto(Reservation reservation)
    {
        return new ReservationDto
        {
            Id = reservation.Id,
            GuestId = reservation.GuestId,
            RoomId = reservation.RoomId,
            CheckInDate = reservation.CheckInDate,
            CheckOutDate = reservation.CheckOutDate,
            Adults = reservation.Adults,
            Children = reservation.Children,
            Status = reservation.Status.ToString(),
            TotalAmount = reservation.TotalAmount,
            SpecialRequests = reservation.SpecialRequests
        };
    }

    public bool Delete(Guid id)
    {
        var reservation = _reservationRepository.GetById(id);
        if (reservation == null)
        {
            return false;
        }

        // When a reservation is deleted, we assume the room should become available again.
        // This keeps room inventory consistent even if users delete instead of cancelling.
        UpdateRoomStatus(reservation.RoomId, RoomStatus.Available);

        return _reservationRepository.Delete(id);
    }

    private static bool TryParseReservationStatus(string status, out ReservationStatus parsed)
    {
        var normalized = status.Replace("-", "", StringComparison.OrdinalIgnoreCase);
        return Enum.TryParse(normalized, true, out parsed);
    }

    private static bool IsCheckInWindowOpen(Reservation reservation, DateTime referenceTime)
    {
        var checkInDateTime = reservation.CheckInDate.ToDateTime(TimeOnly.MinValue);

        if (referenceTime >= checkInDateTime)
        {
            return true;
        }

        return referenceTime >= checkInDateTime.AddHours(-12);
    }

    private void UpdateRoomStatus(Guid roomId, RoomStatus status)
    {
        var room = _roomRepository.GetById(roomId);
        if (room == null || room.Status == status)
        {
            return;
        }

        // Update the status and save
        room.Status = status;
        _roomRepository.Update(room);
    }
}
