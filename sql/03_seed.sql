USE Hotel;
GO

IF NOT EXISTS (
    SELECT 1
    FROM room_types
    WHERE
        name = 'Single'
) BEGIN
INSERT INTO
    room_types (name, price, max_occupancy)
VALUES ('Single', 80.00, 1),
    ('Double', 120.00, 2),
    ('Suite', 200.00, 4),
    ('Deluxe', 260.00, 3);

END

GO

IF NOT EXISTS (SELECT 1 FROM [users] WHERE email = 'admin@hotel.local')
BEGIN
    INSERT INTO [users] (username, full_name, email, password_hash, role)
    VALUES
        ('admin', 'Admin User', 'admin@hotel.local', 'admin123', 'Admin'),
        ('reception', 'Receptionist User', 'reception@hotel.local', '123', 'Receptionist'),
        ('manager', 'Manager User', 'manager@hotel.local', '123', 'Manager');

END

IF NOT EXISTS (SELECT 1 FROM [users] WHERE username = 'ZaidHumsi')
BEGIN
    INSERT INTO [users] (username, full_name, email, password_hash, role)
    VALUES ('ZaidHumsi', 'Zaid Humsi', 'zaid.humsi@hotel.local', 'homsi2003', 'Admin');

END