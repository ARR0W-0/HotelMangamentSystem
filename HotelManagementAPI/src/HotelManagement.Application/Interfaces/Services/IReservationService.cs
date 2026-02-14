using HotelManagement.Application.DTOs.Reservations;

namespace HotelManagement.Application.Interfaces.Services;

public interface IReservationService
{
    IReadOnlyList<ReservationDto> GetAll();
    ReservationDto? GetById(Guid id);
    ReservationDto Create(CreateReservationRequestDto request);
    ReservationDto? Update(Guid id, UpdateReservationRequestDto request);
    ReservationDto? Cancel(Guid id);
    bool Delete(Guid id);
}
