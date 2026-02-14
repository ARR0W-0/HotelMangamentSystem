using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Interfaces.Repositories;

public interface IPaymentRepository
{
    IReadOnlyList<Payment> GetAll();
    Payment? GetById(Guid id);
    Payment Add(Payment payment);
}
