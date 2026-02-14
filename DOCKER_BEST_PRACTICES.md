# Docker Best Practices Applied to This Project

## Overview
This document outlines the Docker best practices applied to the Hotel Management System containerization.

## 1. Multi-Stage Builds

### Frontend (Dockerfile.frontend)
- **Stage 1 - Dependencies**: Node packages installed separately for better cache utilization
- **Stage 2 - Build**: Compiles Vite React application
- **Stage 3 - Production**: Nginx serves static assets (minimal footprint, ~26MB)

**Benefits:**
- Final image contains only production assets, not build tools
- Faster rebuilds due to layer caching
- Smaller runtime footprint

### Backend (HotelManagementAPI/Dockerfile)
- **Stage 1 - Restore**: Restores NuGet dependencies (SDK image)
- **Stage 2 - Build**: Compiles .NET application in Release mode
- **Stage 3 - Runtime**: Alpine-based ASP.NET runtime (~55MB vs 200MB+ base image)

**Benefits:**
- Alpine base reduces image size significantly
- Release mode optimization enables tiered compilation
- Dependency layer cached separately from source code

## 2. Layer Caching Optimization

### Package Installation Order
Both frontends copy `package*.json` before source code:
```dockerfile
COPY package*.json ./
RUN npm install
# ... later ...
COPY src ./src
```

**Why:** If source changes, npm install isn't re-run. Only changed layers rebuild.

### .NET Dependency Caching
```dockerfile
COPY HotelManagementAPI.sln .
COPY src ./src
RUN dotnet restore
```

**Why:** Restoring dependencies is expensive; cache it separately from compilation.

## 3. Image Size Optimization

| Service | Base Image | Final Size |
|---------|-----------|-----------|
| Frontend | nginx:stable-alpine | 26.3 MB |
| API | aspnet:8.0-alpine | 55.1 MB |
| Database | mssql/server:2022 | 600 MB |

**Techniques Used:**
- Alpine-based images for smaller footprints
- Multi-stage builds eliminate build tools from final images
- Minimal dependencies in production stages

## 4. Health Checks

All services include HEALTHCHECK directives:

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost/index.html
```

**Benefits:**
- Docker Compose depends_on waits for service readiness
- Unhealthy containers are restarted automatically
- Debugging visibility in `docker ps` output

## 5. Environment Variables & Configuration

### docker-compose.yml
Uses `.env` file for configuration:
```yaml
SA_PASSWORD: ${SA_PASSWORD:-P@ssw0rd123!}
WEB_PORT: ${WEB_PORT:-5173}
```

### .env.example
Provided for developers to copy and customize:
```
SA_PASSWORD=P@ssw0rd123!
DB_PORT=1433
ASPNETCORE_ENV=Development
```

**Best Practice:** Never commit `.env` files; use `.env.example` as a template.

## 6. Network Configuration

```yaml
networks:
  hotel-network:
    driver: bridge
```

**Benefits:**
- Services communicate via DNS by name (e.g., `http://db:1433`)
- Isolated from other docker-compose projects
- Better security than host networking

## 7. Volume Management

### Database Persistence
```yaml
volumes:
  mssql-data:/var/opt/mssql
```

Data survives container restarts. Named volumes are safer than bind mounts for databases.

### Development Bind Mounts (docker-compose.override.yml)
```yaml
volumes:
  - ./src:/app/src          # Hot reload for React
  - ./HotelManagementAPI/src:/src/src  # Source mapping for .NET
```

Development environment supports live reloading without rebuilding.

## 8. .dockerignore Optimization

Excludes unnecessary files from build context:
- `node_modules` (rebuilt fresh in container)
- `.git`, version control metadata
- Build artifacts (`bin/`, `obj/`)
- IDE files (`.vs`, `.vscode`)
- Documentation files

**Impact:** Smaller build context = faster docker build operations.

## 9. Restart Policies

```yaml
restart: unless-stopped
```

Services restart automatically on crash, but respect manual stops.

## 10. Build Arguments

Frontend accepts build-time arguments:
```dockerfile
ARG VITE_API_URL=http://api:8080
ENV VITE_API_URL=$VITE_API_URL
```

docker-compose.yml overrides per environment:
```yaml
args:
  VITE_API_URL: ${VITE_API_URL:-http://api:8080}
```

## Running the Application

### Production Build
```bash
docker compose up --pull always
```

### Development with Hot Reload
```bash
docker compose -f docker-compose.yml -f docker-compose.override.yml up
```

The override file automatically layers on top, enabling bind mounts and dev settings.

### Custom Configuration
```bash
SA_PASSWORD=MySecurePass123 ASPNETCORE_ENV=Production docker compose up
```

## Performance Tips

1. **Faster Builds:**
   - Docker uses layer caching; change files that change frequently last
   - Pin specific base image versions (not `latest`)

2. **Faster Rebuilds:**
   - Separate dependency layers cache independently
   - Source code changes only recompile, not restore dependencies

3. **Faster Image Pulls:**
   - Alpine-based runtimes (26-55MB vs 200+MB)
   - Use `--pull always` to ensure fresh base images

## Security Considerations

1. **No Root in Runtime:** Base images run as non-root where possible
2. **Environment Secrets:** Use `.env` files (not in Dockerfile)
3. **Network Isolation:** Services on private bridge network
4. **Minimal Footprint:** Smaller images = smaller attack surface

## Files Reference

- `Dockerfile.frontend` - React Vite build
- `HotelManagementAPI/Dockerfile` - .NET API build
- `docker/database/Dockerfile` - SQL Server initialization
- `docker-compose.yml` - Production configuration
- `docker-compose.override.yml` - Development overrides
- `.dockerignore` - Excludes unnecessary files from builds
- `.env.example` - Environment variable template
