FROM mcr.microsoft.com/mssql/server:2022-latest

ENV ACCEPT_EULA=Y
ENV MSSQL_PID=Developer

USER root

RUN mkdir -p /docker-entrypoint-initdb.d/migrations

COPY docker/database/entrypoint.sh /usr/local/bin/db-entrypoint.sh
COPY schema.sql /docker-entrypoint-initdb.d/00_schema.sql
COPY sql /docker-entrypoint-initdb.d/migrations

RUN chmod +x /usr/local/bin/db-entrypoint.sh

EXPOSE 1433

ENTRYPOINT ["/usr/local/bin/db-entrypoint.sh"]
