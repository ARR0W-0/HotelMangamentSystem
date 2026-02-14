using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;
using HotelManagement.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Repositories;

public class SqlReservationRepository : IReservationRepository
{
    private readonly HotelDbContext _db;

    public SqlReservationRepository(HotelDbContext db)
    {
        _db = db;
    }

    public IReadOnlyList<Reservation> GetAll()
    {
        return _db.Reservations.AsNoTracking().ToList();
    }

    public Reservation? GetById(Guid id)
    {
        return _db.Reservations.AsNoTracking().FirstOrDefault(r => r.Id == id);
    }

    public Reservation Add(Reservation reservation)
    {
        _db.Reservations.Add(reservation);
        _db.SaveChanges();
        return reservation;
    }

    public Reservation Update(Reservation reservation)
    {
        _db.Reservations.Update(reservation);
        _db.SaveChanges();
        return reservation;
    }

    public bool Delete(Guid id)
    {
        var entity = _db.Reservations.FirstOrDefault(r => r.Id == id);
        if (entity == null)
        {
            return false;
        }

        _db.Reservations.Remove(entity);
        _db.SaveChanges();
        return true;
    }

    public bool HasOverlappingReservation(Guid roomId, DateOnly checkIn, DateOnly checkOut, Guid? excludeReservationId = null)
    {
        return _db.Reservations.AsNoTracking().Any(reservation =>
            reservation.RoomId == roomId &&
            reservation.Status != ReservationStatus.Cancelled &&
            reservation.Status != ReservationStatus.CheckedOut &&
            (!excludeReservationId.HasValue || reservation.Id != excludeReservationId.Value) &&
            checkIn < reservation.CheckOutDate &&
            checkOut > reservation.CheckInDate);
    }
}
