namespace HotelManagement.Application.DTOs.Reservations;

public class UpdateReservationRequestDto
{
    public Guid? GuestId { get; set; }
    public Guid? RoomId { get; set; }
    public DateOnly? CheckInDate { get; set; }
    public DateOnly? CheckOutDate { get; set; }
    public int? Adults { get; set; }
    public int? Children { get; set; }
    public string? Status { get; set; }
}
