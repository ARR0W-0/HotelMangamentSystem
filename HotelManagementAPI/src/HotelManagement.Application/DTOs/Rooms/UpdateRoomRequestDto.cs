namespace HotelManagement.Application.DTOs.Rooms;

public class UpdateRoomRequestDto
{
    public string? RoomNumber { get; set; }
    public Guid? RoomTypeId { get; set; }
    public int? Floor { get; set; }
    public decimal? BaseRate { get; set; }
    public string? Status { get; set; }
}
