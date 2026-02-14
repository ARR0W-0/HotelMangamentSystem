namespace HotelManagement.Application.DTOs.Attendance;

public class UpdateAttendanceRequestDto
{
    public DateOnly? Date { get; set; }
    public DateTime? ClockInUtc { get; set; }
    public DateTime? ClockOutUtc { get; set; }
    public string? Notes { get; set; }
}
