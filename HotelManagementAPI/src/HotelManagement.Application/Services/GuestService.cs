using HotelManagement.Application.DTOs.Guests;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Services;

public class GuestService : IGuestService
{
    private readonly IGuestRepository _guestRepository;

    public GuestService(IGuestRepository guestRepository)
    {
        _guestRepository = guestRepository;
    }

    public IReadOnlyList<GuestDto> GetAll()
    {
        return _guestRepository.GetAll()
            .Select(MapToDto)
            .ToList();
    }

    public GuestDto? GetById(Guid id)
    {
        var guest = _guestRepository.GetById(id);
        return guest == null ? null : MapToDto(guest);
    }

    public GuestDto Create(CreateGuestRequestDto request)
    {
        var guest = new Guest
        {
            Id = Guid.NewGuid(),
            FirstName = request.FirstName,
            LastName = request.LastName,
            Email = request.Email,
            Phone = request.Phone,
            Nationality = request.Nationality,
            IdentificationType = request.IdentificationType,
            IdentificationNumber = request.IdentificationNumber,
            PassportNumber = request.PassportNumber
        };

        var created = _guestRepository.Add(guest);
        return MapToDto(created);
    }

    public GuestDto? Update(Guid id, UpdateGuestRequestDto request)
    {
        var guest = _guestRepository.GetById(id);
        if (guest == null)
        {
            return null;
        }

        if (!string.IsNullOrWhiteSpace(request.FirstName))
        {
            guest.FirstName = request.FirstName.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.LastName))
        {
            guest.LastName = request.LastName.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            guest.Email = request.Email.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.Phone))
        {
            guest.Phone = request.Phone.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.Nationality))
        {
            guest.Nationality = request.Nationality.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.IdentificationType))
        {
            guest.IdentificationType = request.IdentificationType.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.IdentificationNumber))
        {
            guest.IdentificationNumber = request.IdentificationNumber.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.PassportNumber))
        {
            guest.PassportNumber = request.PassportNumber.Trim();
        }

        var updated = _guestRepository.Update(guest);
        return MapToDto(updated);
    }

    private static GuestDto MapToDto(Guest guest)
    {
        return new GuestDto
        {
            Id = guest.Id,
            Name = string.Join(' ', new[] { guest.FirstName, guest.LastName }.Where(part => !string.IsNullOrWhiteSpace(part))),
            FirstName = guest.FirstName,
            LastName = guest.LastName,
            Email = guest.Email,
            Phone = guest.Phone,
            Nationality = guest.Nationality,
            IdentificationType = guest.IdentificationType,
            IdentificationNumber = guest.IdentificationNumber,
            PassportNumber = guest.PassportNumber
        };
    }
}
