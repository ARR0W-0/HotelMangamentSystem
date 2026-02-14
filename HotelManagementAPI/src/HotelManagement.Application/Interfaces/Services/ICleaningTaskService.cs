using HotelManagement.Application.DTOs.CleaningTasks;

namespace HotelManagement.Application.Interfaces.Services;

public interface ICleaningTaskService
{
    IReadOnlyList<CleaningTaskDto> GetAll();
    IReadOnlyList<CleaningTaskDto> GetForHousekeeper(Guid? housekeeperId);
    IReadOnlyList<CleaningTaskDto> GetCompletedTasks(Guid? housekeeperId = null);
    CleaningTaskDto? GetById(Guid id);
    CleaningTaskDto CreateCheckoutCleaningTask(Guid roomId);
    CleaningTaskDto CreateDailyCleaningTask(Guid roomId);
    CleaningTaskDto CreateManualCleaningTask(CreateCleaningTaskRequestDto request);
    CleaningTaskDto? Update(Guid id, UpdateCleaningTaskRequestDto request);
    HousekeeperDashboardDto GetDashboardSummary();
}


