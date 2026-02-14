namespace HotelManagement.Application.DTOs.CleaningTasks;

public class HousekeeperDashboardDto
{
    public int TotalTasks { get; set; }
    public int PendingTasks { get; set; }
    public int InProgressTasks { get; set; }
    public int CompletedTasks { get; set; }
    public int CheckoutTasks { get; set; }
    public int DailyTasks { get; set; }
    public int RoomsCleaning { get; set; }
    public int RoomsAvailable { get; set; }
    public int RoomsOccupied { get; set; }
    public IReadOnlyList<CleaningTaskDto> RecentCheckoutTasks { get; set; } = new List<CleaningTaskDto>();
    public IReadOnlyList<CleaningTaskDto> RecentDailyTasks { get; set; } = new List<CleaningTaskDto>();
}

