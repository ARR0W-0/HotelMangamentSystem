using HotelManagement.Domain.Entities;

namespace HotelManagement.Application.Interfaces.Repositories;

public interface ICleaningTaskRepository
{
    IReadOnlyList<CleaningTask> GetAll();
    IReadOnlyList<CleaningTask> GetByHousekeeper(Guid housekeeperId);
    CleaningTask? GetById(Guid id);
    CleaningTask Add(CleaningTask task);
    CleaningTask Update(CleaningTask task);
    bool Delete(Guid id);
}


