namespace HotelManagement.Application.DTOs.Rooms;

public class RoomTypeDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int MaxOccupancy { get; set; }
}
