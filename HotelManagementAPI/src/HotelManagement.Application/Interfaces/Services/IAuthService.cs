using HotelManagement.Application.DTOs.Auth;

namespace HotelManagement.Application.Interfaces.Services;

public interface IAuthService
{
    LoginResponseDto Login(LoginRequestDto request);
}
