using HotelManagement.Application.DTOs.Auth;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _userRepository;
    private readonly IPasswordHasherService _passwordHasher;

    public AuthService(IUserRepository userRepository, IPasswordHasherService passwordHasher)
    {
        _userRepository = userRepository;
        _passwordHasher = passwordHasher;
    }

    public LoginResponseDto Login(LoginRequestDto request)
    {
        var loginIdentifier = request.Username?.Trim();
        if (string.IsNullOrWhiteSpace(loginIdentifier))
        {
            throw new InvalidOperationException("Username or email is required");
        }

        var user = _userRepository.GetByUsername(loginIdentifier) ?? _userRepository.GetByEmail(loginIdentifier);
        if (user == null)
        {
            throw new InvalidOperationException("Invalid credentials");
        }

        // Verify hashed password using PBKDF2 comparison
        if (!_passwordHasher.VerifyHashedPassword(user.PasswordHash, request.Password))
        {
            throw new InvalidOperationException("Invalid credentials");
        }

        return BuildLoginResponse(user);
    }

    private static LoginResponseDto BuildLoginResponse(User user)
    {
        return new LoginResponseDto
        {
            AccessToken = "mock-access-token",
            RefreshToken = "mock-refresh-token",
            User = new UserSummaryDto
            {
                Id = user.Id,
                Username = user.Username,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role.ToString()
            }
        };
    }
}
