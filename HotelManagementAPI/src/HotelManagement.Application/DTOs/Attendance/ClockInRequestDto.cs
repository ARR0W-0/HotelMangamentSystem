namespace HotelManagement.Application.DTOs.Attendance;

public class ClockInRequestDto
{
    public Guid StaffId { get; set; }
    public DateTime? TimestampUtc { get; set; }
}
