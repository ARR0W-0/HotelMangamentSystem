# Restore stage - Restore dependencies for better caching
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS restore
WORKDIR /src

# Copy only the solution and project files for dependency resolution
COPY HotelManagementAPI/HotelManagementAPI.sln .
COPY HotelManagementAPI/src ./src

# Restore dependencies
RUN dotnet restore HotelManagementAPI.sln

# Build stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy restored dependencies
COPY --from=restore /src .
COPY HotelManagementAPI/src ./src

# Build and publish in Release mode
RUN dotnet publish src/HotelManagement.API/HotelManagement.API.csproj \
  -c Release \
  -o /app/publish \
  /p:UseAppHost=false \
  /p:TieredCompilation=true \
  /p:PublishTrimmed=false

# Runtime stage - Minimal .NET runtime
FROM mcr.microsoft.com/dotnet/aspnet:8.0-alpine AS runtime

# Enable full globalization support required by Microsoft.Data.SqlClient
RUN apk add --no-cache icu-libs
ENV DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false

WORKDIR /app

# Copy published application
COPY --from=build /app/publish .

# Set environment
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/health || exit 1

EXPOSE 8080

ENTRYPOINT ["dotnet", "HotelManagement.API.dll"]
