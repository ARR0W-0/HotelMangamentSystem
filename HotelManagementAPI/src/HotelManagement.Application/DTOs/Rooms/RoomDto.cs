namespace HotelManagement.Application.DTOs.Rooms;

public class RoomDto
{
    public Guid Id { get; set; }
    public string RoomNumber { get; set; } = string.Empty;
    public Guid RoomTypeId { get; set; }
    public int Floor { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal BaseRate { get; set; }
}
