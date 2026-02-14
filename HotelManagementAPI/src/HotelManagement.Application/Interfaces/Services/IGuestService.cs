using HotelManagement.Application.DTOs.Guests;

namespace HotelManagement.Application.Interfaces.Services;

public interface IGuestService
{
    IReadOnlyList<GuestDto> GetAll();
    GuestDto? GetById(Guid id);
    GuestDto Create(CreateGuestRequestDto request);
    GuestDto? Update(Guid id, UpdateGuestRequestDto request);
}
