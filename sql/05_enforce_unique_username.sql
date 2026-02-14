USE Hotel;
GO

-- Ensure every user has a non-empty username before enforcing uniqueness
UPDATE u
SET
    username = CONCAT(
        'user_',
        RIGHT(
            CONVERT(NVARCHAR (36), NEWID ()),
            8
        )
    )
FROM users u
WHERE (
        username IS NULL
        OR LTRIM(RTRIM(username)) = ''
    );
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE
        name = 'UX_users_username'
        AND object_id = OBJECT_ID ('dbo.users')
) BEGIN
ALTER TABLE dbo.users
ADD CONSTRAINT UX_users_username UNIQUE (username);

END