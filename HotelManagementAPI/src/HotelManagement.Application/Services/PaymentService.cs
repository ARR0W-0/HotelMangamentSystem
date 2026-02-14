using HotelManagement.Application.DTOs.Payments;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;

namespace HotelManagement.Application.Services;

public class PaymentService : IPaymentService
{
    private readonly IPaymentRepository _paymentRepository;

    public PaymentService(IPaymentRepository paymentRepository)
    {
        _paymentRepository = paymentRepository;
    }

    public IReadOnlyList<PaymentDto> GetAll()
    {
        return _paymentRepository.GetAll()
            .Select(MapToDto)
            .ToList();
    }

    public PaymentDto? GetById(Guid id)
    {
        var payment = _paymentRepository.GetById(id);
        return payment == null ? null : MapToDto(payment);
    }

    public PaymentDto Create(CreatePaymentRequestDto request)
    {
        Enum.TryParse<PaymentMethod>(request.Method, true, out var method);

        var payment = new Payment
        {
            Id = Guid.NewGuid(),
            ReservationId = request.ReservationId,
            Amount = request.Amount,
            Method = method,
            PaidAt = DateTime.UtcNow,
            Status = "Paid"
        };

        var created = _paymentRepository.Add(payment);
        return MapToDto(created);
    }

    private static PaymentDto MapToDto(Payment payment)
    {
        return new PaymentDto
        {
            Id = payment.Id,
            ReservationId = payment.ReservationId,
            Amount = payment.Amount,
            Method = payment.Method.ToString(),
            PaidAt = payment.PaidAt,
            Status = payment.Status
        };
    }
}
