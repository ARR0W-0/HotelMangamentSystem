using HotelManagement.Application.DTOs.Common;
using HotelManagement.Application.DTOs.Payments;
using HotelManagement.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.API.Controllers;

[ApiController]
[Route("api/v1/payments")]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentsController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpGet]
    public ActionResult<ApiResponse<IReadOnlyList<PaymentDto>>> GetAll()
    {
        var payments = _paymentService.GetAll();
        return Ok(ApiResponse<IReadOnlyList<PaymentDto>>.Ok(payments));
    }

    [HttpGet("{id:guid}")]
    public ActionResult<ApiResponse<PaymentDto>> GetById(Guid id)
    {
        var payment = _paymentService.GetById(id);
        if (payment == null)
        {
            return NotFound(ApiResponse<PaymentDto>.Fail("Payment not found"));
        }

        return Ok(ApiResponse<PaymentDto>.Ok(payment));
    }

    [HttpPost]
    public ActionResult<ApiResponse<PaymentDto>> Create([FromBody] CreatePaymentRequestDto request)
    {
        var created = _paymentService.Create(request);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<PaymentDto>.Ok(created, "Payment recorded"));
    }
}
