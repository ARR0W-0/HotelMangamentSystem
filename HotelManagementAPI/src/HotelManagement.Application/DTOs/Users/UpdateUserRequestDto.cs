using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Application.DTOs.Users;

public class UpdateUserRequestDto
{
    public string? FullName { get; set; }

    [EmailAddress]
    public string? Email { get; set; }

    public string? Username { get; set; }

    public string? Password { get; set; }

    public string? Role { get; set; }

    public string? Phone { get; set; }
}
