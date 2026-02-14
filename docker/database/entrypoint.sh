#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${SA_PASSWORD:-}" ]]; then
    echo "SA_PASSWORD environment variable is required." >&2
    exit 1
fi

/opt/mssql/bin/sqlservr &
sql_pid=$!

until /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$SA_PASSWORD" -Q "SELECT 1" >/dev/null 2>&1; do
    echo "Waiting for SQL Server to start..."
    sleep 2
done

echo "SQL Server is up. Applying schema and seed scripts."

apply_script() {
    local script_path="$1"
    if [[ -f "$script_path" ]]; then
        echo "Running $(basename "$script_path")"
        /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$SA_PASSWORD" -i "$script_path"
    fi
}

run_directory() {
    local dir="$1"
    if [[ -d "$dir" ]]; then
        find "$dir" -maxdepth 1 -type f -name "*.sql" | sort | while read -r file; do
            apply_script "$file"
        done
    fi
}

apply_script /docker-entrypoint-initdb.d/00_schema.sql
run_directory /docker-entrypoint-initdb.d/migrations

echo "Database initialization completed."
wait "$sql_pid"
