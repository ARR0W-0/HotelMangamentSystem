# ITG Old Town Hotel Management System - Setup Guide

````

---

## 🐳 Run Everything with Docker (Recommended)

Use this option when you want the stack running quickly without installing Node.js, .NET, or SQL Server locally. Docker provisions every dependency (database, API, and compiled frontend) in isolated containers.

### Requirements

- Docker Desktop 4.x or higher (Compose v2 is bundled)
- At least 6 GB of free memory for SQL Server + API + frontend

### 1. Set a strong SA password

The SQL Server container needs an `SA_PASSWORD`. Export it for your terminal session or place it inside an `.env.docker` file before running Compose.

**PowerShell**

```powershell
$env:SA_PASSWORD = "MySup3rStrong!Password"

````

**bash / zsh**

```bash
export SA_PASSWORD='MySup3rStrong!Password'
---
```

If you skip this step the compose file falls back to `P@ssw0rd123!`, but you should override it for any shared environment.

### 2. What gets created

| Service | Port | Description                                                                                                                                                                                                  |
| ------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `db`    | 1433 | Custom image extending `mcr.microsoft.com/mssql/server:2022-latest`. On first boot it runs `schema.sql` plus every script found under `sql/*.sql`, then keeps the database files in the `mssql-data` volume. |
| `api`   | 8080 | Multi-stage build of the ASP.NET Core API. The connection string is injected via `ConnectionStrings__DefaultConnection` so it talks to the `db` container.                                                   |
| `web`   | 5173 | Production Vite build served through Nginx. During the build we set `VITE_API_URL=http://api:8080`, so the SPA always targets the in-cluster API.                                                            |

Dependency order is handled automatically: the API waits for the database health-check, and the frontend waits for the API.

### 3. Useful commands

```powershell
# Build images and start everything in the background


# Watch logs from every service
## 📋 Table of Contents

# Stop containers but keep the database volume


# Stop everything AND wipe the persisted SQL data
1. [System Overview](#system-overview)
```

### 4. Access points

- Frontend UI: http://localhost:5173
- API (Swagger, etc.): http://localhost:8080/swagger
- SQL Server: `localhost,1433` (user `sa`, password = value you set above)

> The Docker workflow is self-contained. The manual steps below remain for developers who prefer native tooling or need to debug specific layers.

---

## 📦 Step 1: Install Prerequisites

2. [Prerequisites](#prerequisites)
3. [Project Architecture](#project-architecture)
4. [Run Everything with Docker (Recommended)](#-run-everything-with-docker-recommended)
5. [Step 1: Install Prerequisites](#step-1-install-prerequisites)
6. [Step 2: Clone and Setup Project](#step-2-clone-and-setup-project)
7. [Step 3: Database Setup](#step-3-database-setup)
8. [Step 4: Backend API Setup (.NET)](#step-4-backend-api-setup-net)
9. [Step 5: Frontend Setup (React)](#step-5-frontend-setup-react)
10. [Step 6: Running the Application](#step-6-running-the-application)
11. [Default Credentials](#default-credentials)
12. [Troubleshooting](#troubleshooting)

---

## 🎯 System Overview

The ITG Old Town Hotel Management System is a full-stack web application designed to manage hotel operations including:

- Room management and bookings
- Guest check-in/check-out
- Staff management and attendance
- Housekeeping tasks
- Administrative reports
- Multi-role authentication (Admin, Receptionist, Housekeeper)

### Technology Stack

- **Frontend:** React 19.2.0 + Vite 7.2.4
- **Backend:** ASP.NET Core 8.0 Web API (Clean Architecture)
- **Database:** Microsoft SQL Server
- **Authentication:** JWT Bearer Tokens

---

## ✅ Prerequisites

Before you begin, ensure you have the following installed on your system:

### Required Software

| Software                                | Version        | Download Link                                                                                                   |
| --------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------- |
| **Node.js**                             | 18.x or higher | [nodejs.org](https://nodejs.org/)                                                                               |
| **npm**                                 | 9.x or higher  | (comes with Node.js)                                                                                            |
| **.NET SDK**                            | 8.0            | [dotnet.microsoft.com](https://dotnet.microsoft.com/download/dotnet/8.0)                                        |
| **SQL Server**                          | 2019 or higher | [microsoft.com/sql-server](https://www.microsoft.com/en-us/sql-server/sql-server-downloads)                     |
| **SQL Server Management Studio (SSMS)** | Latest         | [docs.microsoft.com/ssms](https://docs.microsoft.com/en-us/sql/ssms/download-sql-server-management-studio-ssms) |
| **Git**                                 | Latest         | [git-scm.com](https://git-scm.com/)                                                                             |

### Optional but Recommended

- **Visual Studio 2022** (for .NET development) or **Visual Studio Code** with C# extension
- **Postman** (for API testing)

---

## 🏗️ Project Architecture

```
ITG-Old-Town/
│
├── HotelManagementAPI/              # .NET Core Backend API
│   └── src/
│       ├── HotelManagement.API/       # API Controllers & Entry Point
│       ├── HotelManagement.Application/  # Business Logic
│       ├── HotelManagement.Domain/    # Domain Entities
│       └── HotelManagement.Infrastructure/  # Data Access
│
├── src/                              # React Frontend Application
│   ├── api/                          # API Communication Layer
│   ├── components/                   # Reusable Components
│   ├── context/                      # React Context
│   ├── pages/                        # Page Components
│   ├── layout/                       # Layout Components
│   └── utils/                        # Utility Functions
│
├── schema.sql                        # Database Schema
├── sql/03_seed.sql                   # Seed Data
├── package.json                      # Frontend Dependencies
└── .env                              # Environment Variables (create this)
```

---

## 📦 Step 1: Install Prerequisites

### 1.1 Install Node.js and npm

1. Download Node.js from [nodejs.org](https://nodejs.org/)
2. Run the installer and follow the prompts
3. Verify installation:

```powershell
node --version
# Should output: v18.x.x or higher

npm --version
# Should output: 9.x.x or higher
```

### 1.2 Install .NET 8.0 SDK

1. Download .NET 8.0 SDK from [dotnet.microsoft.com](https://dotnet.microsoft.com/download/dotnet/8.0)
2. Run the installer
3. Verify installation:

```powershell
dotnet --version
# Should output: 8.0.x
```

### 1.3 Install SQL Server

#### Option A: SQL Server Express (Free)

1. Download SQL Server Express from [microsoft.com/sql-server/sql-server-downloads](https://www.microsoft.com/en-us/sql-server/sql-server-downloads)
2. Run the installer and choose "Basic" installation
3. Note down the server instance name (usually `localhost\SQLEXPRESS` or just `localhost`)

#### Option B: SQL Server Developer Edition (Free, Full Features)

1. Download from the same link above
2. Choose "Download Developer Edition"
3. Follow installation prompts

### 1.4 Install SQL Server Management Studio (SSMS)

1. Download from [docs.microsoft.com/ssms](https://docs.microsoft.com/en-us/sql/ssms/download-sql-server-management-studio-ssms)
2. Install SSMS
3. Launch SSMS and connect to your SQL Server instance

---

## 📂 Step 2: Clone and Setup Project

### 2.1 Clone the Repository

```powershell
# Navigate to your desired directory
cd C:\Projects

# Clone the repository (replace with your actual repo URL)
git clone <your-repository-url>

# Navigate into the project directory
cd ITG-Old-Town
```

### 2.2 Verify Project Structure

Ensure all the main folders are present:

- `HotelManagementAPI/`
- `src/`
- `schema.sql`
- `sql/03_seed.sql`

---

## 🗄️ Step 3: Database Setup

### 3.1 Open SQL Server Management Studio (SSMS)

1. Launch SSMS
2. Connect to your SQL Server instance
   - **Server name:** `localhost` or `localhost\SQLEXPRESS`
   - **Authentication:** Windows Authentication (recommended) or SQL Server Authentication

### 3.2 Create the Database and Tables

1. In SSMS, click **File** → **Open** → **File**
2. Navigate to your project folder and open `schema.sql`
3. Execute the script by pressing **F5** or clicking **Execute**

This will:

- Create a database named `Hotel`
- Create all required tables (`users`, `rooms`, `bookings`, `guests`, `tasks`, `attendance`, etc.)
- Set up foreign key relationships

### 3.3 Insert Seed Data

1. In SSMS, click **File** → **Open** → **File**
2. Navigate to `sql/03_seed.sql` and open it
3. Execute the script by pressing **F5**

This will populate the database with:

- Room types (Single, Double, Suite, Deluxe)
- Default user accounts
- Sample room data (optional)

### 3.4 Verify Database Creation

```sql
-- Run this query to verify the database was created
USE Hotel;
GO

-- Check tables
SELECT TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE';

-- Check users
SELECT username, email, role FROM users;
```

You should see multiple tables and at least 3-4 default users.

---

## 🔧 Step 4: Backend API Setup (.NET)

### 4.1 Navigate to the API Project

```powershell
cd HotelManagementAPI
```

### 4.2 Configure Database Connection

1. Open `src/HotelManagement.API/appsettings.json`
2. Add your SQL Server connection string:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=Hotel;Integrated Security=true;TrustServerCertificate=true"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "JwtSettings": {
    "SecretKey": "YourSuperSecretKeyHere_MinimumLength32Characters!",
    "Issuer": "HotelManagementAPI",
    "Audience": "HotelManagementClient",
    "ExpirationMinutes": 1440
  },
  "AllowedHosts": "*"
}
```

**Important:** Update the connection string based on your SQL Server configuration:

- **Windows Authentication:** `Server=localhost;Database=Hotel;Integrated Security=true;TrustServerCertificate=true`
- **SQL Server Authentication:** `Server=localhost;Database=Hotel;User Id=sa;Password=YourPassword;TrustServerCertificate=true`

### 4.3 Restore NuGet Packages

```powershell
dotnet restore
```

### 4.4 Build the Project

```powershell
dotnet build
```

If you encounter errors, check:

- .NET SDK version (`dotnet --version` should be 8.0.x)
- All project files are present
- Connection string is valid

### 4.5 Run the API

```powershell
dotnet run --project src/HotelManagement.API/HotelManagement.API.csproj
```

The API should start and display something like:

```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5000
info: Microsoft.Hosting.Lifetime[0]
      Application started. Press Ctrl+C to shut down.
```

**Note the port number** (usually 5000 or 5137). You'll need this for the frontend configuration.

### 4.6 Test the API

Open a browser and navigate to:

- `http://localhost:5000/api` or
- `http://localhost:5000/swagger` (if Swagger UI is configured)

You should see the API documentation or a response indicating the API is running.

---

## ⚛️ Step 5: Frontend Setup (React)

### 5.1 Navigate to Project Root

Open a **new terminal/PowerShell window** (keep the backend running in the first one):

```powershell
cd C:\Projects\ITG-Old-Town
```

### 5.2 Install npm Dependencies

```powershell
npm install
```

This will install all required packages:

- React 19.2.0
- React Router DOM 7.13.0
- Vite 7.2.4
- FontAwesome 7.1.0
- And all dev dependencies

### 5.3 Create Environment File

Create a file named `.env` in the project root directory:

```powershell
# Create .env file
New-Item -Path ".env" -ItemType File -Force
```

Open `.env` and add the following configuration:

```env
# Backend API URL
# Update the port number if your API is running on a different port
VITE_API_URL=http://localhost:5000/api
```

**Important:**

- Replace `5000` with the actual port your .NET API is running on
- Do NOT add a trailing slash
- If using `/api/v1` endpoint structure, update accordingly

### 5.4 Verify Configuration

Check that your frontend API client is correctly configured:

```powershell
# View the client configuration
Get-Content src/api/client.js
```

The `baseURL` should use `import.meta.env.VITE_API_URL`.

---

## 🚀 Step 6: Running the Application

### 6.1 Start Backend API (Terminal 1)

```powershell
cd HotelManagementAPI
dotnet run --project src/HotelManagement.API/HotelManagement.API.csproj
```

Wait until you see:

```
Now listening on: http://localhost:5000
```

### 6.2 Start Frontend (Terminal 2)

In a **new terminal window**:

```powershell
cd C:\Projects\ITG-Old-Town
npm run dev
```

You should see:

```
  VITE v7.2.4  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

### 6.3 Access the Application

Open your web browser and navigate to:

```
http://localhost:5173
```

You should see the **Login Page** of the Hotel Management System.

---

## 🔑 Default Credentials

Use these credentials to log in and test different roles:

> **Note:** You can sign in with either the username or the email listed below.

### Admin Account

- **Username:** `admin`
- **Email:** `admin@hotel.local`
- **Password:** `admin123`
- **Role:** Administrator (full access)

### Receptionist Account

- **Username:** `reception`
- **Email:** `reception@hotel.local`
- **Password:** `123`
- **Role:** Receptionist (bookings, check-in/out, guests)

### Zaid's Admin Account

- **Username:** `ZaidHumsi`
- **Email:** `zaid.humsi@hotel.local`
- **Password:** `homsi2003`
- **Role:** Administrator

**Security Note:** Change these default passwords in production!

---

## 🎨 Application Features by Role

### Admin Dashboard

- Room management (CRUD operations)
- Staff management
- Bookings overview
- Guest management
- Attendance tracking
- Reports and analytics

### Receptionist Dashboard

- Guest check-in/check-out
- Room availability
- Booking management
- Guest information
- Attendance tracking

### Housekeeper Dashboard

- Assigned room tasks
- Room cleaning status
- Task completion
- Attendance tracking

---

## 🐛 Troubleshooting

### Common Issues and Solutions

#### Issue 1: "VITE_API_URL is not configured"

**Solution:**

1. Ensure `.env` file exists in project root
2. Verify it contains: `VITE_API_URL=http://localhost:5000/api`
3. Restart the dev server (`Ctrl+C` then `npm run dev`)

#### Issue 2: "Cannot connect to database"

**Solution:**

1. Verify SQL Server is running (check Services in Windows)
2. Check connection string in `appsettings.json`
3. Test database connection in SSMS
4. Ensure database `Hotel` exists

#### Issue 3: Backend API won't start

**Solution:**

```powershell
# Check .NET SDK version
dotnet --version

# Clean and rebuild
dotnet clean
dotnet restore
dotnet build

# Check for port conflicts
netstat -ano | findstr :5000
```

#### Issue 4: Frontend shows 404 errors for API calls

**Solutions:**

1. Verify backend is running: `http://localhost:5000/api`
2. Check `.env` file has correct port
3. Verify API endpoints in browser/Postman
4. Check browser console for CORS errors

#### Issue 5: CORS Errors

**Solution:**
Ensure your backend API has CORS configured properly in `Program.cs`:

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp",
        policy => policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials());
});

// Later in the file:
app.UseCors("AllowReactApp");
```

#### Issue 6: Port Already in Use

**Backend (5000):**

```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

**Frontend (5173):**

```powershell
# Same process for port 5173
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

#### Issue 7: npm install fails

**Solution:**

```powershell
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json

# Reinstall
npm install
```

---

## 📚 Additional Resources

### Development Tools

- **Visual Studio Code Extensions:**
  - ES7+ React/Redux/React-Native snippets
  - ESLint
  - Prettier
  - C# (for .NET development)
  - SQL Server (mssql)

### Useful Commands

```powershell
# Frontend
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint

# Backend
dotnet run           # Run the API
dotnet build         # Build the project
dotnet test          # Run tests (if available)
dotnet watch run     # Run with hot reload

# Database
# (Run in SSMS)
USE Hotel;
EXEC sp_help 'users';  # View table structure
```

---

## 🔐 Security Recommendations

Before deploying to production:

1. **Change default passwords** in the database
2. **Update JWT Secret Key** in `appsettings.json` (use a strong random key)
3. **Enable HTTPS** for both frontend and backend
4. **Configure proper CORS** policies (don't use `AllowAnyOrigin` in production)
5. **Use environment-specific** configuration files
6. **Enable SQL Server Authentication** with strong passwords
7. **Implement rate limiting** on API endpoints
8. **Add input validation** and sanitization
9. **Set up logging** and monitoring
10. **Regular security audits** and dependency updates

---

## 📞 Support

If you encounter issues not covered in this guide:

1. Check the `PROJECT_STATUS.md` for current project status
2. Review `DATABASE_MIGRATION.md` for database-specific information
3. Check API documentation at `http://localhost:5000/swagger`
4. Review browser console (F12) for frontend errors
5. Check backend console for API errors

---

## ✅ Quick Start Checklist

Use this checklist to ensure everything is set up correctly:

- [ ] Node.js 18+ installed (`node --version`)
- [ ] .NET 8.0 SDK installed (`dotnet --version`)
- [ ] SQL Server installed and running
- [ ] SSMS installed
- [ ] Project cloned/downloaded
- [ ] Database created (`schema.sql` executed)
- [ ] Seed data loaded (`03_seed.sql` executed)
- [ ] Backend dependencies restored (`dotnet restore`)
- [ ] Backend connection string configured
- [ ] Backend API running on port 5000
- [ ] Frontend dependencies installed (`npm install`)
- [ ] `.env` file created with correct API URL
- [ ] Frontend running on port 5173
- [ ] Can log in with default credentials
- [ ] All features accessible (rooms, bookings, guests, etc.)

---

## 🎉 Congratulations!

If you've completed all steps, you now have a fully functional Hotel Management System running locally!

**Next Steps:**

- Explore different user roles (Admin, Receptionist, Housekeeper)
- Test all features (rooms, bookings, guests, attendance, tasks)
- Customize the system for your specific needs
- Deploy to a production environment

---

**Last Updated:** February 9, 2026  
**Document Version:** 1.0.0  
**Maintained by:** ITG Development Team
