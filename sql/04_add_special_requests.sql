USE Hotel;
GO

-- Add missing special_requests column to reservations table
IF NOT EXISTS (
    SELECT 1
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME = 'reservations'
    AND COLUMN_NAME = 'special_requests'
)
BEGIN
    ALTER TABLE reservations
    ADD special_requests NVARCHAR(500) NULL;
    PRINT 'Added special_requests column to reservations table';
END
ELSE
BEGIN
    PRINT 'special_requests column already exists in reservations table';
END
GO

-- Create staff_attendance table if it doesn't exist
IF NOT EXISTS (
    SELECT 1
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_NAME = 'staff_attendance'
)
BEGIN
    CREATE TABLE staff_attendance (
        id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        staff_id UNIQUEIDENTIFIER NOT NULL,
        date DATE NOT NULL,
        clock_in_utc DATETIME2 NOT NULL,
        clock_out_utc DATETIME2 NULL,
        total_hours DECIMAL(6, 2) NULL,
        notes NVARCHAR(500) NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    PRINT 'Created staff_attendance table';
END
ELSE
BEGIN
    PRINT 'staff_attendance table already exists';
END
GO

-- Create cleaning_tasks table if it doesn't exist
IF NOT EXISTS (
    SELECT 1
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_NAME = 'cleaning_tasks'
)
BEGIN
    CREATE TABLE cleaning_tasks (
        id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        room_id UNIQUEIDENTIFIER NOT NULL,
        housekeeper_id UNIQUEIDENTIFIER NULL,
        task_type NVARCHAR(50) NOT NULL,
        priority NVARCHAR(20) NOT NULL DEFAULT 'Normal',
        status NVARCHAR(30) NOT NULL DEFAULT 'Pending',
        notes NVARCHAR(500) NULL,
        created_at_utc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        started_at_utc DATETIME2 NULL,
        completed_at_utc DATETIME2 NULL,
        CONSTRAINT fk_cleaning_tasks_rooms FOREIGN KEY (room_id) REFERENCES rooms (id),
        CONSTRAINT fk_cleaning_tasks_users FOREIGN KEY (housekeeper_id) REFERENCES users (id)
    );
    PRINT 'Created cleaning_tasks table';
END
ELSE
BEGIN
    PRINT 'cleaning_tasks table already exists';
END
GO

PRINT 'Schema fix completed successfully!';
GO
