using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Enums;
using Microsoft.Extensions.DependencyInjection;

namespace HotelManagement.API.BackgroundServices;

/// <summary>
/// Simple background service that, once per day, creates daily cleaning tasks
/// for all currently occupied rooms (taskType = "daily", priority = "normal").
/// </summary>
public class DailyCleaningTaskScheduler : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    // Time to generate daily stayover cleaning tasks (local hotel time).
    // Business rule: Daily cleaning window is 9:00–15:00, so we create tasks at 9:00.
    private readonly TimeOnly _runAtLocalTime = new(9, 0); // 09:00 local time

    public DailyCleaningTaskScheduler(IServiceScopeFactory scopeFactory)
    {
        _scopeFactory = scopeFactory;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var now = DateTime.Now;
                var todayRun = now.Date + _runAtLocalTime.ToTimeSpan();
                DateTime nextRun;

                if (now < todayRun)
                {
                    // Before today's scheduled time -> wait until today at 11:00.
                    nextRun = todayRun;
                }
                else
                {
                    // After today's scheduled time -> run immediately once as a "catch‑up",
                    // then schedule the next run for tomorrow at 11:00.
                    await RunOnce(stoppingToken);

                    if (stoppingToken.IsCancellationRequested)
                    {
                        break;
                    }

                    nextRun = todayRun.AddDays(1);
                }

                var delay = nextRun - now;
                if (delay > TimeSpan.Zero)
                {
                    await Task.Delay(delay, stoppingToken);
                }

                if (stoppingToken.IsCancellationRequested)
                {
                    break;
                }

                await RunOnce(stoppingToken);
            }
            catch (TaskCanceledException)
            {
                // shutting down
            }
        }
    }

    private async Task RunOnce(CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var roomRepository = scope.ServiceProvider.GetRequiredService<IRoomRepository>();
        var cleaningTaskRepository = scope.ServiceProvider.GetRequiredService<ICleaningTaskRepository>();
        var cleaningTaskService = scope.ServiceProvider.GetRequiredService<ICleaningTaskService>();

        var today = DateOnly.FromDateTime(DateTime.Now);

        // Get all occupied rooms
        var occupiedRooms = roomRepository.GetAll()
            .Where(r => r.Status == RoomStatus.Occupied)
            .ToList();

        if (occupiedRooms.Count == 0)
        {
            return;
        }

        // Avoid creating duplicate daily tasks for the same day & room
        var existingTasks = cleaningTaskRepository.GetAll()
            .Where(t => t.TaskType == "daily" && DateOnly.FromDateTime(t.CreatedAtUtc) == today)
            .ToList();

        foreach (var room in occupiedRooms)
        {
            if (existingTasks.Any(t => t.RoomId == room.Id))
            {
                continue;
            }

            // Create a daily cleaning task for this occupied room
            cleaningTaskService.CreateDailyCleaningTask(room.Id);
        }

        await Task.CompletedTask;
    }
}


