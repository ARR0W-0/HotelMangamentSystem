using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Domain.Entities;
using HotelManagement.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Infrastructure.Repositories;

public class SqlPaymentRepository : IPaymentRepository
{
    private readonly HotelDbContext _db;

    public SqlPaymentRepository(HotelDbContext db)
    {
        _db = db;
    }

    public IReadOnlyList<Payment> GetAll()
    {
        return _db.Payments.AsNoTracking().ToList();
    }

    public Payment? GetById(Guid id)
    {
        return _db.Payments.AsNoTracking().FirstOrDefault(p => p.Id == id);
    }

    public Payment Add(Payment payment)
    {
        _db.Payments.Add(payment);
        _db.SaveChanges();
        return payment;
    }
}
