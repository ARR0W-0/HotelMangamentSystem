using HotelManagement.Domain.Enums;

namespace HotelManagement.Domain.Entities;

public class Payment
{
    public Guid Id { get; set; }
    public Guid ReservationId { get; set; }
    public decimal Amount { get; set; }
    public PaymentMethod Method { get; set; }
    public DateTime PaidAt { get; set; }
    public string Status { get; set; } = "Paid";
}
