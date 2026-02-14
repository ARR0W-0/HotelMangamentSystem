using HotelManagement.Application.DTOs.Users;

namespace HotelManagement.Application.Interfaces.Services;

public interface IUserService
{
    IReadOnlyList<UserDto> GetAll();
    UserDto? GetById(Guid id);
    UserDto Create(CreateUserRequestDto request);
    UserDto? Update(Guid id, UpdateUserRequestDto request);
    void Delete(Guid id);
}
