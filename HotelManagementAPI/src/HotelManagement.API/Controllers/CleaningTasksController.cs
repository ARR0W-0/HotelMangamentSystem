using HotelManagement.Application.DTOs.CleaningTasks;
using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/tasks")]
public class CleaningTasksController : ControllerBase
{
    private readonly ICleaningTaskService _cleaningTaskService;

    public CleaningTasksController(ICleaningTaskService cleaningTaskService)
    {
        _cleaningTaskService = cleaningTaskService;
    }

    [HttpGet]
    public ActionResult<ApiResponse<IReadOnlyList<CleaningTaskDto>>> GetAll([FromQuery] Guid? housekeeperId)
    {
        var tasks = _cleaningTaskService.GetForHousekeeper(housekeeperId);
        return Ok(ApiResponse<IReadOnlyList<CleaningTaskDto>>.Ok(tasks));
    }

    [HttpGet("me")]
    public ActionResult<ApiResponse<IReadOnlyList<CleaningTaskDto>>> GetMyTasks()
    {
        // For now, we do not have per-user auth wiring here, so return all tasks.
        // Frontend is typically used by a single housekeeper account.
        var tasks = _cleaningTaskService.GetAll();
        return Ok(ApiResponse<IReadOnlyList<CleaningTaskDto>>.Ok(tasks));
    }

    [HttpGet("completed")]
    public ActionResult<ApiResponse<IReadOnlyList<CleaningTaskDto>>> GetCompletedTasks([FromQuery] Guid? housekeeperId)
    {
        var tasks = _cleaningTaskService.GetCompletedTasks(housekeeperId);
        return Ok(ApiResponse<IReadOnlyList<CleaningTaskDto>>.Ok(tasks));
    }

    /// <summary>
    /// Manually create a cleaning task for a specific room.
    /// Intended for Admin / Reception users to assign extra cleaning.
    /// </summary>
    [HttpPost]
    public ActionResult<ApiResponse<CleaningTaskDto>> Create([FromBody] CreateCleaningTaskRequestDto request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ApiResponse<CleaningTaskDto>.Fail("Invalid request payload."));
        }

        try
        {
            var created = _cleaningTaskService.CreateManualCleaningTask(request);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<CleaningTaskDto>.Ok(created, "Cleaning task created"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<CleaningTaskDto>.Fail(ex.Message));
        }
        catch (Exception)
        {
            return StatusCode(StatusCodes.Status500InternalServerError, ApiResponse<CleaningTaskDto>.Fail("Failed to create cleaning task."));
        }
    }

    [HttpGet("dashboard")]
    public ActionResult<ApiResponse<HousekeeperDashboardDto>> GetDashboard()
    {
        var dashboard = _cleaningTaskService.GetDashboardSummary();
        return Ok(ApiResponse<HousekeeperDashboardDto>.Ok(dashboard));
    }

    [HttpGet("{id:guid}")]
    public ActionResult<ApiResponse<CleaningTaskDto>> GetById(Guid id)
    {
        var task = _cleaningTaskService.GetById(id);
        if (task == null)
        {
            return NotFound(ApiResponse<CleaningTaskDto>.Fail("Task not found"));
        }

        return Ok(ApiResponse<CleaningTaskDto>.Ok(task));
    }

    [HttpPatch("{id:guid}")]
    public ActionResult<ApiResponse<CleaningTaskDto>> Update(Guid id, [FromBody] UpdateCleaningTaskRequestDto request)
    {
        try
        {
            var updated = _cleaningTaskService.Update(id, request);
            if (updated == null)
            {
                // Task not found
                return NotFound(ApiResponse<CleaningTaskDto>.Fail("Task not found"));
            }

            return Ok(ApiResponse<CleaningTaskDto>.Ok(updated, "Task updated"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<CleaningTaskDto>.Fail(ex.Message));
        }
    }
}


