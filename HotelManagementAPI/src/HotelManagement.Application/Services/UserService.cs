using HotelManagement.Application.DTOs.Users;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;

namespace HotelManagement.Application.Services;

public class UserService : IUserService
{
    private readonly IUserRepository _userRepository;
    private readonly IPasswordHasherService _passwordHasher;

    public UserService(IUserRepository userRepository, IPasswordHasherService passwordHasher)
    {
        _userRepository = userRepository;
        _passwordHasher = passwordHasher;
    }

    public IReadOnlyList<UserDto> GetAll()
    {
        return _userRepository.GetAll()
            .Select(MapToDto)
            .ToList();
    }

    public UserDto? GetById(Guid id)
    {
        var user = _userRepository.GetById(id);
        return user == null ? null : MapToDto(user);
    }

    public UserDto Create(CreateUserRequestDto request)
    {
        var normalizedEmail = request.Email.Trim();
        var normalizedUsername = request.Username.Trim();

        // Validate unique email
        var existingByEmail = _userRepository.GetByEmail(normalizedEmail);
        if (existingByEmail != null)
        {
            throw new InvalidOperationException("Email already exists");
        }

        // Validate unique username
        var existingByUsername = _userRepository.GetByUsername(normalizedUsername);
        if (existingByUsername != null)
        {
            throw new InvalidOperationException("Username already exists");
        }

        // Parse role
        if (!Enum.TryParse<UserRole>(request.Role, true, out var role))
        {
            throw new InvalidOperationException($"Invalid role: {request.Role}");
        }

        // Hash password
        var passwordHash = _passwordHasher.HashPassword(request.Password);

        var user = new User
        {
            Id = Guid.NewGuid(),
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            Username = normalizedUsername,
            PasswordHash = passwordHash,
            Role = role
        };

        var created = _userRepository.Add(user);
        return MapToDto(created);
    }

    public UserDto? Update(Guid id, UpdateUserRequestDto request)
    {
        var user = _userRepository.GetById(id);
        if (user == null)
        {
            return null;
        }

        // Update fields if provided
        if (!string.IsNullOrWhiteSpace(request.FullName))
        {
            user.FullName = request.FullName.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            // Check if email is unique
            var normalizedUpdateEmail = request.Email.Trim();
            var existingByEmail = _userRepository.GetByEmail(normalizedUpdateEmail);
            if (existingByEmail != null && existingByEmail.Id != id)
            {
                throw new InvalidOperationException("Email already exists");
            }
            user.Email = normalizedUpdateEmail;
        }

        if (!string.IsNullOrWhiteSpace(request.Username))
        {
            var normalizedUpdateUsername = request.Username.Trim();
            // Check if username is unique
            var existingByUsername = _userRepository.GetByUsername(normalizedUpdateUsername);
            if (existingByUsername != null && existingByUsername.Id != id)
            {
                throw new InvalidOperationException("Username already exists");
            }
            user.Username = normalizedUpdateUsername;
        }

        if (!string.IsNullOrWhiteSpace(request.Role))
        {
            if (Enum.TryParse<UserRole>(request.Role, true, out var role))
            {
                user.Role = role;
            }
            else
            {
                throw new InvalidOperationException($"Invalid role: {request.Role}");
            }
        }

        if (!string.IsNullOrWhiteSpace(request.Password))
        {
            user.PasswordHash = _passwordHasher.HashPassword(request.Password);
        }

        var updated = _userRepository.Update(user);
        return MapToDto(updated);
    }

    public void Delete(Guid id)
    {
        _userRepository.Delete(id);
    }

    private static UserDto MapToDto(User user)
    {
        return new UserDto
        {
            Id = user.Id,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            Role = user.Role.ToString()
        };
    }
}
