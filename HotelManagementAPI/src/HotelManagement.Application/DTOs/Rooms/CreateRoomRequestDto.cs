namespace HotelManagement.Application.DTOs.Rooms;

public class CreateRoomRequestDto
{
    public string RoomNumber { get; set; } = string.Empty;
    public Guid RoomTypeId { get; set; }
    public int Floor { get; set; }
    public decimal BaseRate { get; set; }
}
