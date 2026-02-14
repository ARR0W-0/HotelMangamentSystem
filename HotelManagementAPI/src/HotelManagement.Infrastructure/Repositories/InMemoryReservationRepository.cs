using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;
using HotelManagement.Infrastructure.MockData;

namespace HotelManagement.Infrastructure.Repositories;

public class InMemoryReservationRepository : IReservationRepository
{
    public IReadOnlyList<Reservation> GetAll()
    {
        return MockDataStore.Reservations;
    }

    public Reservation? GetById(Guid id)
    {
        return MockDataStore.Reservations.FirstOrDefault(r => r.Id == id);
    }

    public Reservation Add(Reservation reservation)
    {
        MockDataStore.Reservations.Add(reservation);
        return reservation;
    }

    public Reservation Update(Reservation reservation)
    {
        var index = MockDataStore.Reservations.FindIndex(r => r.Id == reservation.Id);
        if (index >= 0)
        {
            MockDataStore.Reservations[index] = reservation;
        }

        return reservation;
    }

    public bool Delete(Guid id)
    {
        var removed = MockDataStore.Reservations.RemoveAll(r => r.Id == id);
        return removed > 0;
    }

    public bool HasOverlappingReservation(Guid roomId, DateOnly checkIn, DateOnly checkOut, Guid? excludeReservationId = null)
    {
        return MockDataStore.Reservations.Any(reservation =>
            reservation.RoomId == roomId &&
            reservation.Status != ReservationStatus.Cancelled &&
                reservation.Status != ReservationStatus.CheckedOut &&
                (!excludeReservationId.HasValue || reservation.Id != excludeReservationId.Value) &&
            checkIn < reservation.CheckOutDate &&
            checkOut > reservation.CheckInDate);
    }
}
