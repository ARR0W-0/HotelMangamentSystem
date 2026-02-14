using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Interfaces.Repositories;

public interface IReservationRepository
{
    IReadOnlyList<Reservation> GetAll();
    Reservation? GetById(Guid id);
    Reservation Add(Reservation reservation);
    Reservation Update(Reservation reservation);
    bool Delete(Guid id);
    bool HasOverlappingReservation(Guid roomId, DateOnly checkIn, DateOnly checkOut, Guid? excludeReservationId = null);
}
