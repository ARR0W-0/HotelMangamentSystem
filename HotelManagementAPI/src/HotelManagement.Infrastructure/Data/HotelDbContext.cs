using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Data;

public class HotelDbContext : DbContext
{
    public HotelDbContext(DbContextOptions<HotelDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Room> Rooms => Set<Room>();
    public DbSet<RoomType> RoomTypes => Set<RoomType>();
    public DbSet<Guest> Guests => Set<Guest>();
    public DbSet<Reservation> Reservations => Set<Reservation>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<StaffAttendance> StaffAttendances => Set<StaffAttendance>();
    public DbSet<CleaningTask> CleaningTasks => Set<CleaningTask>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");
            entity.HasKey(u => u.Id);
            entity.Property(u => u.Id).HasColumnName("id");
            entity.Property(u => u.Username)
                .HasColumnName("username")
                .HasMaxLength(50)
                .IsRequired();
            entity.Property(u => u.FullName).HasColumnName("full_name");
            entity.Property(u => u.Email).HasColumnName("email");
            entity.Property(u => u.PasswordHash).HasColumnName("password_hash");
            entity.Property(u => u.Role)
                .HasColumnName("role")
                .HasConversion<string>();
            entity.HasIndex(u => u.Username).IsUnique();
        });

        modelBuilder.Entity<Room>(entity =>
        {
            entity.ToTable("rooms");
            entity.HasKey(r => r.Id);
            entity.Property(r => r.Id).HasColumnName("id");
            entity.Property(r => r.RoomNumber).HasColumnName("room_number");
            entity.Property(r => r.RoomTypeId).HasColumnName("room_type_id");
            entity.Property(r => r.Floor).HasColumnName("floor");
            entity.Property(r => r.BaseRate)
                .HasColumnName("base_rate")
                .HasPrecision(10, 2);
            entity.Property(r => r.Status)
                .HasColumnName("status")
                .HasConversion<string>();
        });

        modelBuilder.Entity<RoomType>(entity =>
        {
            entity.ToTable("room_types");
            entity.HasKey(rt => rt.Id);
            entity.Property(rt => rt.Id).HasColumnName("id");
            entity.Property(rt => rt.Name).HasColumnName("name");
            entity.Property(rt => rt.Price)
                .HasColumnName("price")
                .HasPrecision(10, 2);
            entity.Property(rt => rt.MaxOccupancy).HasColumnName("max_occupancy");
        });

        modelBuilder.Entity<Guest>(entity =>
        {
            entity.ToTable("guests");
            entity.HasKey(g => g.Id);
            entity.Property(g => g.Id).HasColumnName("id");
            entity.Property(g => g.FirstName).HasColumnName("first_name");
            entity.Property(g => g.LastName).HasColumnName("last_name");
            entity.Property(g => g.Email).HasColumnName("email");
            entity.Property(g => g.Phone).HasColumnName("phone");
            entity.Property(g => g.Nationality).HasColumnName("nationality");
            entity.Property(g => g.IdentificationType).HasColumnName("identification_type");
            entity.Property(g => g.IdentificationNumber).HasColumnName("identification_number");
            entity.Property(g => g.PassportNumber).HasColumnName("passport_number");
        });

        modelBuilder.Entity<Reservation>(entity =>
        {
            entity.ToTable("reservations");
            entity.HasKey(r => r.Id);
            entity.Property(r => r.Id).HasColumnName("id");
            entity.Property(r => r.GuestId).HasColumnName("guest_id");
            entity.Property(r => r.RoomId).HasColumnName("room_id");
            entity.Property(r => r.CheckInDate).HasColumnName("check_in_date").HasColumnType("date");
            entity.Property(r => r.CheckOutDate).HasColumnName("check_out_date").HasColumnType("date");
            entity.Property(r => r.Adults).HasColumnName("adults");
            entity.Property(r => r.Children).HasColumnName("children");
            entity.Property(r => r.TotalAmount)
                .HasColumnName("total_amount")
                .HasPrecision(10, 2);
            entity.Property(r => r.Status)
                .HasColumnName("status")
                .HasConversion<string>();
            entity.Property(r => r.SpecialRequests)
                .HasColumnName("special_requests")
                .HasMaxLength(500);
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.ToTable("payments");
            entity.HasKey(p => p.Id);
            entity.Property(p => p.Id).HasColumnName("id");
            entity.Property(p => p.ReservationId).HasColumnName("reservation_id");
            entity.Property(p => p.Amount)
                .HasColumnName("amount")
                .HasPrecision(10, 2);
            entity.Property(p => p.Method)
                .HasColumnName("payment_method")
                .HasConversion<string>();
            entity.Property(p => p.PaidAt).HasColumnName("payment_date");
            entity.Property(p => p.Status).HasColumnName("payment_status");
        });

        modelBuilder.Entity<StaffAttendance>(entity =>
        {
            entity.ToTable("staff_attendance");
            entity.HasKey(a => a.Id);
            entity.Property(a => a.Id).HasColumnName("id");
            entity.Property(a => a.StaffId).HasColumnName("staff_id");
            entity.Property(a => a.Date)
                .HasColumnName("date")
                .HasColumnType("date");
            entity.Property(a => a.ClockInUtc)
                .HasColumnName("clock_in_utc")
                .HasColumnType("datetime2");
            entity.Property(a => a.ClockOutUtc)
                .HasColumnName("clock_out_utc")
                .HasColumnType("datetime2");
            entity.Property(a => a.TotalHours)
                .HasColumnName("total_hours")
                .HasPrecision(6, 2);
            entity.Property(a => a.Notes)
                .HasColumnName("notes")
                .HasMaxLength(500);
        });

        modelBuilder.Entity<CleaningTask>(entity =>
        {
            entity.ToTable("cleaning_tasks");
            entity.HasKey(t => t.Id);
            entity.Property(t => t.Id).HasColumnName("id");
            entity.Property(t => t.RoomId).HasColumnName("room_id");
            entity.Property(t => t.HousekeeperId).HasColumnName("housekeeper_id");
            entity.Property(t => t.TaskType).HasColumnName("task_type");
            entity.Property(t => t.Priority).HasColumnName("priority");
            entity.Property(t => t.Status).HasColumnName("status");
            entity.Property(t => t.Notes)
                .HasColumnName("notes")
                .HasMaxLength(500);
            entity.Property(t => t.CreatedAtUtc).HasColumnName("created_at_utc");
            entity.Property(t => t.StartedAtUtc).HasColumnName("started_at_utc");
            entity.Property(t => t.CompletedAtUtc).HasColumnName("completed_at_utc");
        });

        base.OnModelCreating(modelBuilder);
    }
}
