using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Application.DTOs.Rooms;

public class UpdateRoomTypeRequestDto
{
    [StringLength(50, MinimumLength = 2)]
    public string? Name { get; set; }

    [Range(0.01, 100000)]
    public decimal? Price { get; set; }

    [Range(1, 10)]
    public int? MaxOccupancy { get; set; }
}
