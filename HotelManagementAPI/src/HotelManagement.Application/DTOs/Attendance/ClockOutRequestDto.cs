namespace HotelManagement.Application.DTOs.Attendance;

public class ClockOutRequestDto
{
    public Guid StaffId { get; set; }
    public DateTime? TimestampUtc { get; set; }
}
