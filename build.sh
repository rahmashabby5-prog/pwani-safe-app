#!/usr/bin/env bash
# exit on error
set -o errexit

# Install dependencies
pip install --upgrade pip
pip install -r pwani/requirements.txt

# Run migrations and collect static files
python pwani/manage.py collectstatic --no-input
python pwani/manage.py migrate
