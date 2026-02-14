using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;

namespace HotelManagement.Infrastructure.MockData;

public static class MockDataStore
{
    public static List<Room> Rooms { get; } = new()
    {
        new Room
        {
            Id = Guid.Parse("b6d3f971-4de9-4d4b-bb10-9d7f404e2a8e"),
            RoomNumber = "101",
            RoomTypeId = Guid.Parse("7ab10b3c-8c8a-4c57-a7f0-8f9a64d8d12a"),
            Floor = 1,
            Status = RoomStatus.Available,
            BaseRate = 120m
        },
        new Room
        {
            Id = Guid.Parse("54a6f1b2-cbdb-4f78-8b42-430e7e0f4d3d"),
            RoomNumber = "102",
            RoomTypeId = Guid.Parse("7ab10b3c-8c8a-4c57-a7f0-8f9a64d8d12a"),
            Floor = 1,
            Status = RoomStatus.Occupied,
            BaseRate = 120m
        }
    };

    public static List<Guest> Guests { get; } = new()
    {
        new Guest
        {
            Id = Guid.Parse("f39c0b5a-6e55-4f62-8b18-2c9e6e64b7a8"),
            FirstName = "Jane",
            LastName = "Smith",
            Email = "jane.smith@email.com",
            Phone = "+1-555-0123",
            Nationality = "USA",
            IdentificationType = "Passport",
            IdentificationNumber = "ID123456",
            PassportNumber = "P987654321"
        }
    };

    public static List<Reservation> Reservations { get; } = new()
    {
        new Reservation
        {
            Id = Guid.Parse("0cce7f0b-0ab4-4c7a-a2b5-59a1e7e9b2d2"),
            GuestId = Guid.Parse("f39c0b5a-6e55-4f62-8b18-2c9e6e64b7a8"),
            RoomId = Guid.Parse("b6d3f971-4de9-4d4b-bb10-9d7f404e2a8e"),
            CheckInDate = new DateOnly(2026, 2, 10),
            CheckOutDate = new DateOnly(2026, 2, 12),
            Adults = 2,
            Children = 0,
            Status = ReservationStatus.Confirmed,
            TotalAmount = 240m
        }
    };

    public static List<Payment> Payments { get; } = new()
    {
        new Payment
        {
            Id = Guid.Parse("7ad5a2b6-9f48-4d2e-a6ed-79c3f4c6b7a5"),
            ReservationId = Guid.Parse("0cce7f0b-0ab4-4c7a-a2b5-59a1e7e9b2d2"),
            Amount = 240m,
            Method = PaymentMethod.CreditCard,
            PaidAt = DateTime.UtcNow.AddDays(-1),
            Status = "Completed"
        }
    };

    public static List<User> Users { get; } = new()
    {
        new User
        {
            Id = Guid.Parse("16b8c3c3-2e5d-4f6b-92b1-6c5e5fb1a2c2"),
            Username = "admin",
            Email = "admin@hotel.com",
            FullName = "Admin User",
            PasswordHash = "Password123!",
            Role = UserRole.Admin
        },
        new User
        {
            Id = Guid.Parse("f4c47f93-2c0c-48d7-9d88-ef6b58e9b1b1"),
            Username = "reception",
            Email = "reception@hotel.com",
            FullName = "Reception Staff",
            PasswordHash = "Password123!",
            Role = UserRole.Receptionist
        }
    };
}
