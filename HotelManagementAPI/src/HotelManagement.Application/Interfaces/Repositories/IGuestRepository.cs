using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Interfaces.Repositories;

public interface IGuestRepository
{
    IReadOnlyList<Guest> GetAll();
    Guest? GetById(Guid id);
    Guest Add(Guest guest);
    Guest Update(Guest guest);
}
