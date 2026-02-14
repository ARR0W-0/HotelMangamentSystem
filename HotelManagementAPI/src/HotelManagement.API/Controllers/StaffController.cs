using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.DTOs.Users;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/staff")]
public class StaffController : ControllerBase
{
    private readonly IUserService _userService;

    public StaffController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public ActionResult<ApiResponse<IReadOnlyList<UserDto>>> GetAll()
    {
        try
        {
            var users = _userService.GetAll();
            return Ok(ApiResponse<IReadOnlyList<UserDto>>.Ok(users));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<IReadOnlyList<UserDto>>.Fail($"Error retrieving staff: {ex.Message}"));
        }
    }

    [HttpGet("{id:guid}")]
    public ActionResult<ApiResponse<UserDto>> GetById(Guid id)
    {
        try
        {
            var user = _userService.GetById(id);
            if (user == null)
            {
                return NotFound(ApiResponse<UserDto>.Fail("Staff member not found"));
            }

            return Ok(ApiResponse<UserDto>.Ok(user));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<UserDto>.Fail($"Error retrieving staff member: {ex.Message}"));
        }
    }

    [HttpPost]
    public ActionResult<ApiResponse<UserDto>> Create([FromBody] CreateUserRequestDto request)
    {
        try
        {
            var created = _userService.Create(request);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<UserDto>.Ok(created, "Staff member created successfully"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<UserDto>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<UserDto>.Fail($"Error creating staff member: {ex.Message}"));
        }
    }

    [HttpPatch("{id:guid}")]
    public ActionResult<ApiResponse<UserDto>> Update(Guid id, [FromBody] UpdateUserRequestDto request)
    {
        try
        {
            var updated = _userService.Update(id, request);
            if (updated == null)
            {
                return NotFound(ApiResponse<UserDto>.Fail("Staff member not found"));
            }

            return Ok(ApiResponse<UserDto>.Ok(updated, "Staff member updated successfully"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<UserDto>.Fail(ex.Message));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<UserDto>.Fail($"Error updating staff member: {ex.Message}"));
        }
    }

    [HttpDelete("{id:guid}")]
    public ActionResult<ApiResponse<object>> Delete(Guid id)
    {
        try
        {
            _userService.Delete(id);
            return Ok(ApiResponse<object>.Ok(null, "Staff member deleted successfully"));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<object>.Fail($"Error deleting staff member: {ex.Message}"));
        }
    }
}
