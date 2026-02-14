using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Application.DTOs.CleaningTasks;

public class CreateCleaningTaskRequestDto
{
    [Required]
    public Guid RoomId { get; set; }

    /// <summary>
    /// Task type: "checkout" | "daily".
    /// </summary>
    [Required]
    public string TaskType { get; set; } = string.Empty;

    /// <summary>
    /// Optional priority, e.g. "urgent" | "normal".
    /// If omitted, a sensible default will be chosen based on TaskType.
    /// </summary>
    public string? Priority { get; set; }

    /// <summary>
    /// Optional notes to describe the task.
    /// </summary>
    public string? Notes { get; set; }
}

