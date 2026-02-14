using HotelManagement.Application.DTOs.Payments;

namespace HotelManagement.Application.Interfaces.Services;

public interface IPaymentService
{
    IReadOnlyList<PaymentDto> GetAll();
    PaymentDto? GetById(Guid id);
    PaymentDto Create(CreatePaymentRequestDto request);
}
