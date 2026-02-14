using HotelManagement.Application.Interfaces.Repositories;
using HotelManagement.Application.Interfaces.Services;
using HotelManagement.Application.Services;
using HotelManagement.API.Seed;
using HotelManagement.API.BackgroundServices;
using HotelManagement.Infrastructure.Data;
using HotelManagement.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddUserSecrets<Program>(optional: true);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:5174")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("Connection string 'DefaultConnection' is missing. Set user-secrets or appsettings.");
}

builder.Services.AddDbContext<HotelDbContext>(options =>
    options.UseSqlServer(connectionString));

builder.Services.AddScoped<IAttendanceRepository, SqlAttendanceRepository>();
builder.Services.AddScoped<IRoomRepository, SqlRoomRepository>();
builder.Services.AddScoped<IRoomTypeRepository, SqlRoomTypeRepository>();
builder.Services.AddScoped<IReservationRepository, SqlReservationRepository>();
builder.Services.AddScoped<IGuestRepository, SqlGuestRepository>();
builder.Services.AddScoped<IPaymentRepository, SqlPaymentRepository>();
builder.Services.AddScoped<IUserRepository, SqlUserRepository>();
builder.Services.AddScoped<ICleaningTaskRepository, SqlCleaningTaskRepository>();

builder.Services.AddScoped<IAttendanceService, AttendanceService>();
builder.Services.AddScoped<IRoomService, RoomService>();
builder.Services.AddScoped<IRoomTypeService, RoomTypeService>();
builder.Services.AddScoped<IReservationService, ReservationService>();
builder.Services.AddScoped<IGuestService, GuestService>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<ICleaningTaskService, CleaningTaskService>();
builder.Services.AddHostedService<DailyCleaningTaskScheduler>();
builder.Services.AddSingleton<IPasswordHasherService, Pbkdf2PasswordHasher>();

var app = builder.Build();

DatabaseSeeder.SeedAdminUser(app.Services);

// CORS must be very early in the pipeline, before any other middleware
// This ensures CORS headers are added to all responses, including error responses
app.UseCors("Frontend");

// Add middleware to ensure CORS headers are included even when exceptions occur
app.Use(async (context, next) =>
{
    try
    {
        await next();
    }
    catch (Exception ex)
    {
        // Ensure CORS headers are added to error responses
        if (!context.Response.HasStarted)
        {
            context.Response.Headers.Append("Access-Control-Allow-Origin", "http://localhost:5173");
            context.Response.Headers.Append("Access-Control-Allow-Credentials", "true");
            context.Response.StatusCode = 500;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync($"{{\"error\":\"An error occurred: {ex.Message}\"}}");
        }
    }
});

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();
