using System.ComponentModel.DataAnnotations.Schema;

namespace HotelManagement.Domain.Entities;

public class StaffAttendance
{
    public Guid Id { get; set; }
    public Guid StaffId { get; set; }
    public DateOnly Date { get; set; }
    public DateTime ClockInUtc { get; set; }
    public DateTime? ClockOutUtc { get; set; }
    public decimal? TotalHours { get; set; }
    public string? Notes { get; set; }
}
