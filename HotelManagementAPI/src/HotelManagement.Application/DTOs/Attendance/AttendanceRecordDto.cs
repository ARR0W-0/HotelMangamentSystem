namespace HotelManagement.Application.DTOs.Attendance;

public class AttendanceRecordDto
{
    public Guid Id { get; set; }
    public Guid StaffId { get; set; }
    public string Date { get; set; } = string.Empty;

    // Raw timestamps (UTC) - useful for clients that need to compute durations.
    public DateTime ClockInUtc { get; set; }
    public DateTime? ClockOutUtc { get; set; }

    // Human-friendly local-time strings for display.
    public string ClockIn { get; set; } = string.Empty;
    public string? ClockOut { get; set; }
    public double? TotalHours { get; set; }
    public string? Notes { get; set; }
}
