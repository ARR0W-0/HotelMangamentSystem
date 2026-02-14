namespace HotelManagement.Application.DTOs.Payments;

public class CreatePaymentRequestDto
{
    public Guid ReservationId { get; set; }
    public decimal Amount { get; set; }
    public string Method { get; set; } = string.Empty;
}
