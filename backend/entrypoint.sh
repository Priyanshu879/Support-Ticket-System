#!/bin/sh
set -e

echo "Applying database migrations..."
python manage.py migrate --no-input

echo "Starting server..."
exec "$@"
