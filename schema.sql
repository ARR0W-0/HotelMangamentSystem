CREATE DATABASE Hotel;
GO

USE Hotel;
GO

CREATE TABLE users (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID (),
    username NVARCHAR (50) NOT NULL UNIQUE,
    full_name NVARCHAR (150) NOT NULL,
    email NVARCHAR (150) NOT NULL UNIQUE,
    password_hash NVARCHAR (255) NOT NULL,
    role NVARCHAR (30) NOT NULL CHECK (
        role IN (
            'Admin',
            'Receptionist',
            'Housekeeper'
        )
    ),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME ()
);
GO

CREATE TABLE room_types (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID (),
    name NVARCHAR (50) NOT NULL UNIQUE,
    price DECIMAL(10, 2) NOT NULL,
    max_occupancy INT NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME ()
);
GO

CREATE TABLE rooms (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID (),
    room_number NVARCHAR (10) NOT NULL UNIQUE,
    room_type_id UNIQUEIDENTIFIER NOT NULL,
    floor INT NOT NULL,
    base_rate DECIMAL(10, 2) NOT NULL,
    status NVARCHAR (30) NOT NULL CHECK (
        status IN (
            'Available',
            'Occupied',
            'Cleaning',
            'Maintenance',
            'Reserved'
        )
    ),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME (),
    CONSTRAINT fk_rooms_room_types FOREIGN KEY (room_type_id) REFERENCES room_types (id)
);
GO

CREATE TABLE guests (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID (),
    first_name NVARCHAR (100) NOT NULL,
    last_name NVARCHAR (100) NOT NULL,
    email NVARCHAR (150) NOT NULL,
    phone NVARCHAR (20) NOT NULL,
    nationality NVARCHAR (100) NOT NULL DEFAULT '',
    identification_type NVARCHAR (50) NOT NULL DEFAULT '',
    identification_number NVARCHAR (100) NOT NULL DEFAULT '',
    passport_number NVARCHAR (100) NOT NULL DEFAULT '',
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME ()
);
GO

CREATE TABLE reservations (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID (),
    guest_id UNIQUEIDENTIFIER NOT NULL,
    room_id UNIQUEIDENTIFIER NOT NULL,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    adults INT NOT NULL,
    children INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status NVARCHAR (30) NOT NULL DEFAULT 'Confirmed' CHECK (
        status IN (
            'Pending',
            'Confirmed',
            'CheckedIn',
            'CheckedOut',
            'Cancelled'
        )
    ),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME (),
    CONSTRAINT fk_reservations_guests FOREIGN KEY (guest_id) REFERENCES guests (id),
    CONSTRAINT fk_reservations_rooms FOREIGN KEY (room_id) REFERENCES rooms (id),
    CONSTRAINT ck_reservations_dates CHECK (
        check_out_date > check_in_date
    )
);
GO

CREATE TABLE payments (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID (),
    reservation_id UNIQUEIDENTIFIER NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method NVARCHAR (30) NOT NULL CHECK (
        payment_method IN (
            'Cash',
            'CreditCard',
            'DebitCard',
            'Online'
        )
    ),
    payment_status NVARCHAR (30) NOT NULL DEFAULT 'Pending' CHECK (
        payment_status IN ('Pending', 'Paid', 'Refunded')
    ),
    payment_date DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME (),
    CONSTRAINT fk_payments_reservations FOREIGN KEY (reservation_id) REFERENCES reservations (id)
);
GO

CREATE TABLE otp_codes (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID (),
    user_id UNIQUEIDENTIFIER NULL,
    otp_hash NVARCHAR (255) NULL,
    expires_at DATETIME2 NULL,
    is_used BIT NOT NULL DEFAULT 0,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME (),
    CONSTRAINT fk_otp_codes_users FOREIGN KEY (user_id) REFERENCES users (id)
);
GO

CREATE INDEX idx_reservations_guest_id ON reservations (guest_id);

CREATE INDEX idx_reservations_room_id ON reservations (room_id);

CREATE INDEX idx_reservations_dates ON reservations (check_in_date, check_out_date);

CREATE INDEX idx_rooms_status ON rooms (status);

CREATE INDEX idx_payments_reservation_id ON payments (reservation_id);
GO

INSERT INTO
    room_types (name, price, max_occupancy)
VALUES ('Single', 80.00, 1),
    ('Double', 120.00, 2),
    ('Suite', 200.00, 4),
    ('Deluxe', 260.00, 3);
GO

INSERT INTO
    users (
        username,
        full_name,
        email,
        password_hash,
        role
    )
VALUES (
        'admin',
        'Admin User',
        'admin@hotel.local',
        'admin123',
        'Admin'
    ),
    (
        'reception',
        'Receptionist User',
        'reception@hotel.local',
        '123',
        'Receptionist'
    ),
    (
        'housekeeper',
        'Housekeeper User',
        'housekeeper@hotel.local',
        '123',
        'Housekeeper'
    ),
    (
        'ZaidHumsi',
        'Zaid Humsi',
        'zaid.humsi@hotel.local',
        'homsi2003',
        'Admin'
    );
GO