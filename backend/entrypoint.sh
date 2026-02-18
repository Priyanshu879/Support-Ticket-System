#!/bin/sh
set -e

echo "Applying database migrations..."
python manage.py migrate --no-input

echo "Starting development server..."
exec python manage.py runserver 0.0.0.0:8000
