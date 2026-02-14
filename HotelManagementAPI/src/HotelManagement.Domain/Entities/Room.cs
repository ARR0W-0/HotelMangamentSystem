using HotelManagement.Domain.Enums;

namespace HotelManagement.Domain.Entities;

public class Room
{
    public Guid Id { get; set; }
    public string RoomNumber { get; set; } = string.Empty;
    public Guid RoomTypeId { get; set; }
    public int Floor { get; set; }
    public RoomStatus Status { get; set; }
    public decimal BaseRate { get; set; }
}
