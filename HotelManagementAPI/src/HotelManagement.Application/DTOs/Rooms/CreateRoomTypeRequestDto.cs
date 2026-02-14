using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Application.DTOs.Rooms;

public class CreateRoomTypeRequestDto
{
    [Required]
    [StringLength(50, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [Range(0.01, 100000)]
    public decimal Price { get; set; }

    [Required]
    [Range(1, 10)]
    public int MaxOccupancy { get; set; }
}
