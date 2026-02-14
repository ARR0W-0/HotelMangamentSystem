namespace HotelManagement.Application.DTOs.Attendance;

public class AttendanceSummaryDto
{
    public string Date { get; set; } = string.Empty;
    public int PresentCount { get; set; }
    public int OnDutyCount { get; set; }
    public int CompletedCount { get; set; }
    public double TotalHoursWorked { get; set; }
}
