using HotelManagement.Application.DTOs.CleaningTasks;
using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Domain.Entities;
using HotelManagement.Domain.Enums;

namespace HotelManagement.Application.Services;

public class CleaningTaskService : ICleaningTaskService
{
    private readonly ICleaningTaskRepository _taskRepository;
    private readonly IRoomRepository _roomRepository;
    private readonly IReservationRepository _reservationRepository;

    public CleaningTaskService(ICleaningTaskRepository taskRepository, IRoomRepository roomRepository, IReservationRepository reservationRepository)
    {
        _taskRepository = taskRepository;
        _roomRepository = roomRepository;
        _reservationRepository = reservationRepository;
    }

    public IReadOnlyList<CleaningTaskDto> GetAll()
    {
        // Filter out all completed tasks from main view.
        // Completed tasks are visible via the /tasks/completed endpoint.
        return _taskRepository.GetAll()
            .Where(t => t.Status != "completed")
            .OrderByDescending(t => t.CreatedAtUtc)
            .Select(MapToDto)
            .ToList();
    }

    public IReadOnlyList<CleaningTaskDto> GetForHousekeeper(Guid? housekeeperId)
    {
        var tasks = housekeeperId.HasValue
            ? _taskRepository.GetByHousekeeper(housekeeperId.Value)
            : _taskRepository.GetAll();

        // Filter out all completed tasks from main view.
        // Completed tasks are visible via the /tasks/completed endpoint.
        return tasks
            .Where(t => t.Status != "completed")
            .OrderByDescending(t => t.CreatedAtUtc)
            .Select(MapToDto)
            .ToList();
    }

    public IReadOnlyList<CleaningTaskDto> GetCompletedTasks(Guid? housekeeperId = null)
    {
        var tasks = housekeeperId.HasValue
            ? _taskRepository.GetByHousekeeper(housekeeperId.Value)
            : _taskRepository.GetAll();

        // Return only completed tasks (for viewing completed task history)
        return tasks
            .Where(t => t.Status == "completed")
            .OrderByDescending(t => t.CompletedAtUtc ?? t.CreatedAtUtc)
            .Select(MapToDto)
            .ToList();
    }

    public CleaningTaskDto? GetById(Guid id)
    {
        var task = _taskRepository.GetById(id);
        return task == null ? null : MapToDto(task);
    }

    public CleaningTaskDto CreateCheckoutCleaningTask(Guid roomId)
    {
        var now = DateTime.UtcNow;

        var task = new CleaningTask
        {
            Id = Guid.NewGuid(),
            RoomId = roomId,
            TaskType = "checkout",
            Priority = "urgent",
            Status = "pending",
            CreatedAtUtc = now,
        };

        var created = _taskRepository.Add(task);
        return MapToDto(created);
    }

    public CleaningTaskDto CreateDailyCleaningTask(Guid roomId)
    {
        var now = DateTime.UtcNow;

        var task = new CleaningTask
        {
            Id = Guid.NewGuid(),
            RoomId = roomId,
            TaskType = "daily",
            Priority = "normal",
            Status = "pending",
            Notes = "Daily cleaning",
            CreatedAtUtc = now,
        };

        var created = _taskRepository.Add(task);
        return MapToDto(created);
    }

    public CleaningTaskDto CreateManualCleaningTask(CreateCleaningTaskRequestDto request)
    {
        if (request == null)
        {
            throw new ArgumentNullException(nameof(request));
        }

        var room = _roomRepository.GetById(request.RoomId);
        if (room == null)
        {
            throw new InvalidOperationException("Room not found.");
        }

        var normalizedType = (request.TaskType ?? string.Empty).Trim().ToLowerInvariant();
        if (normalizedType is not ("checkout" or "daily"))
        {
            throw new InvalidOperationException("TaskType must be either 'checkout' or 'daily'.");
        }

        var normalizedPriority = (request.Priority ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalizedPriority))
        {
            normalizedPriority = normalizedType == "checkout" ? "urgent" : "normal";
        }

        var now = DateTime.UtcNow;

        var task = new CleaningTask
        {
            Id = Guid.NewGuid(),
            RoomId = request.RoomId,
            TaskType = normalizedType,
            Priority = normalizedPriority,
            Status = "pending",
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            CreatedAtUtc = now,
        };

        var created = _taskRepository.Add(task);
        return MapToDto(created);
    }

    public CleaningTaskDto? Update(Guid id, UpdateCleaningTaskRequestDto request)
    {
        var task = _taskRepository.GetById(id);
        if (task == null)
        {
            return null;
        }

        var previousStatus = task.Status;

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            var normalized = request.Status.Trim().ToLowerInvariant();
            if (normalized is not ("pending" or "in-progress" or "completed"))
            {
                throw new InvalidOperationException("Invalid task status");
            }

            if (normalized != task.Status)
            {
                task.Status = normalized;

                var now = DateTime.UtcNow;
                if (normalized == "in-progress" && task.StartedAtUtc == null)
                {
                    task.StartedAtUtc = now;
                }
                else if (normalized == "completed" && task.CompletedAtUtc == null)
                {
                    task.CompletedAtUtc = now;

                    // Only checkout cleaning tasks should change room status from Cleaning to Available/Reserved.
                    // Daily cleaning tasks don't change room status because guests are still checked in.
                    if (task.TaskType == "checkout")
                    {
                        var room = _roomRepository.GetById(task.RoomId);
                        if (room != null)
                        {
                            // Update room status when cleaning is completed
                            // If room is in Cleaning status, update to Available or Reserved
                            // If room is in any other status, still update based on reservations
                            var today = DateOnly.FromDateTime(DateTime.UtcNow);
                            
                            // Check if there's an active reservation (Pending or Confirmed) for this room
                            // that starts today or in the future
                            var hasUpcomingReservation = _reservationRepository.GetAll()
                                .Any(r => r.RoomId == task.RoomId
                                    && (r.Status == ReservationStatus.Pending || r.Status == ReservationStatus.Confirmed)
                                    && r.Status != ReservationStatus.Cancelled
                                    && r.Status != ReservationStatus.CheckedOut
                                    && r.CheckInDate >= today);

                            // Update room status: Available if no upcoming reservation, Reserved if there is one
                            room.Status = hasUpcomingReservation ? RoomStatus.Reserved : RoomStatus.Available;
                            _roomRepository.Update(room);
                        }
                        // Keep the task as completed so it appears in the Completed Tasks view.
                    }
                    // Daily cleaning tasks: room stays Occupied (no status change needed), task remains for records
                }
            }
        }

        if (!string.IsNullOrWhiteSpace(request.Notes))
        {
            task.Notes = request.Notes;
        }

        var updated = _taskRepository.Update(task);
        return MapToDto(updated);
    }

    public HousekeeperDashboardDto GetDashboardSummary()
    {
        var allTaskEntities = _taskRepository.GetAll().ToList();
        var allTasks = allTaskEntities.Select(MapToDto).ToList();
        var activeTasks = allTasks.Where(t => t.Status != "completed").ToList();

        var allRooms = _roomRepository.GetAll().ToList();

        var checkoutActive = activeTasks.Where(t => t.TaskType == "checkout").ToList();
        var dailyActive = activeTasks.Where(t => t.TaskType == "daily").ToList();

        return new HousekeeperDashboardDto
        {
            TotalTasks = activeTasks.Count,
            PendingTasks = activeTasks.Count(t => t.Status == "pending"),
            InProgressTasks = activeTasks.Count(t => t.Status == "in-progress"),
            CompletedTasks = allTasks.Count(t => t.Status == "completed"),
            CheckoutTasks = checkoutActive.Count,
            DailyTasks = dailyActive.Count,
            RoomsCleaning = allRooms.Count(r => r.Status == Domain.Enums.RoomStatus.Cleaning),
            RoomsAvailable = allRooms.Count(r => r.Status == Domain.Enums.RoomStatus.Available),
            RoomsOccupied = allRooms.Count(r => r.Status == Domain.Enums.RoomStatus.Occupied),
            RecentCheckoutTasks = checkoutActive.OrderByDescending(t => t.CreatedAtUtc).Take(5).ToList(),
            RecentDailyTasks = dailyActive.OrderByDescending(t => t.CreatedAtUtc).Take(5).ToList(),
        };
    }

    private CleaningTaskDto MapToDto(CleaningTask task)
    {
        var room = _roomRepository.GetById(task.RoomId);
        var roomNumber = room?.RoomNumber ?? string.Empty;

        return new CleaningTaskDto
        {
            Id = task.Id,
            RoomId = task.RoomId,
            RoomNumber = roomNumber,
            HousekeeperId = task.HousekeeperId,
            TaskType = task.TaskType,
            Priority = task.Priority,
            Status = task.Status,
            Notes = task.Notes,
            CreatedAtUtc = task.CreatedAtUtc,
            StartedAtUtc = task.StartedAtUtc,
            CompletedAtUtc = task.CompletedAtUtc,
        };
    }
}


