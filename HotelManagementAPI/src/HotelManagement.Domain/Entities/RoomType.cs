namespace HotelManagement.Domain.Entities;

public class RoomType
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int MaxOccupancy { get; set; }
}
