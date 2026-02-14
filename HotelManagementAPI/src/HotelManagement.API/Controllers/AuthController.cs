using HotelManagement.Application.DTOs.Auth;
using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("login")]
    public ActionResult<ApiResponse<LoginResponseDto>> Login([FromBody] LoginRequestDto request)
    {
        try
        {
            var result = _authService.Login(request);
            return Ok(ApiResponse<LoginResponseDto>.Ok(result));
        }
        catch (InvalidOperationException ex)
        {
            return Unauthorized(ApiResponse<LoginResponseDto>.Fail(ex.Message));
        }
    }

    [HttpPost("logout")]
    public ActionResult<ApiResponse<string>> Logout()
    {
        // Stateless auth for now: client clears its local session/token.
        return Ok(ApiResponse<string>.Ok("Logged out"));
    }
}
