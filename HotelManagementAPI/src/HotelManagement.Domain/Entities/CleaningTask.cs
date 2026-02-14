using System;

namespace HotelManagement.Domain.Entities;

public class CleaningTask
{
    public Guid Id { get; set; }
    public Guid RoomId { get; set; }
    public Guid? HousekeeperId { get; set; }

    public string TaskType { get; set; } = string.Empty; // e.g. "Checkout", "Daily"
    public string Priority { get; set; } = "normal"; // "normal" | "urgent"
    public string Status { get; set; } = "pending"; // "pending" | "in-progress" | "completed"

    public string? Notes { get; set; }

    public DateTime CreatedAtUtc { get; set; }
    public DateTime? StartedAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
}


