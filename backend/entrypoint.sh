#!/bin/sh
set -e

if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL environment variable is not set."
  echo "Add it to your .env file:"
  echo "  DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require"
  exit 1
fi

echo "Applying database migrations..."
python manage.py migrate --no-input

echo "Starting server..."
exec "$@"
