using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.MockData;

namespace HotelManagement.Infrastructure.Repositories;

public class InMemoryPaymentRepository : IPaymentRepository
{
    public IReadOnlyList<Payment> GetAll()
    {
        return MockDataStore.Payments;
    }

    public Payment? GetById(Guid id)
    {
        return MockDataStore.Payments.FirstOrDefault(p => p.Id == id);
    }

    public Payment Add(Payment payment)
    {
        MockDataStore.Payments.Add(payment);
        return payment;
    }
}
