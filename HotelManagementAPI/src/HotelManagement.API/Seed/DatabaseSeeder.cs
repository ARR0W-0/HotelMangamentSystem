using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;

namespace HotelManagement.API.Seed;

public static class DatabaseSeeder
{
    public static void SeedAdminUser(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var userRepository = scope.ServiceProvider.GetRequiredService<IUserRepository>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasherService>();

        // Seed all default users with hashed passwords
        SeedUser(userRepository, passwordHasher, "admin", "Admin User", "admin@hotel.local", "admin123", UserRole.Admin);
        SeedUser(userRepository, passwordHasher, "reception", "Receptionist User", "reception@hotel.local", "123", UserRole.Receptionist);
        SeedUser(userRepository, passwordHasher, "housekeeper", "Housekeeper User", "housekeeper@hotel.local", "123", UserRole.Housekeeper);
        SeedUser(userRepository, passwordHasher, "ZaidHumsi", "Zaid Humsi", "zaid.humsi@hotel.local", "homsi2003", UserRole.Admin);
    }

    private static void SeedUser(
        IUserRepository userRepository,
        IPasswordHasherService passwordHasher,
        string username,
        string fullName,
        string email,
        string password,
        UserRole role)
    {
        var existing = userRepository.GetByUsername(username) ?? userRepository.GetByEmail(email);
        if (existing != null)
        {
            // If user exists but has plain text password, update it with hashed password
            // Check if password is not hashed (doesn't start with "pbkdf2:")
            if (!existing.PasswordHash.StartsWith("pbkdf2:", StringComparison.OrdinalIgnoreCase))
            {
                existing.PasswordHash = passwordHasher.HashPassword(password);
                userRepository.Update(existing);
            }
            // Ensure username is set if missing
            if (string.IsNullOrWhiteSpace(existing.Username))
            {
                existing.Username = username;
                userRepository.Update(existing);
            }
            return;
        }

        var user = new User
        {
            Id = Guid.NewGuid(),
            Username = username,
            Email = email,
            FullName = fullName,
            PasswordHash = passwordHasher.HashPassword(password),
            Role = role
        };

        userRepository.Add(user);
    }
}
