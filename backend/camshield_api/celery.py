"""Celery application for CamShield async task processing."""

import os
from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "camshield_api.settings")

app = Celery("camshield")
# Pull CELERY_* settings from Django settings.
app.config_from_object("django.conf:settings", namespace="CELERY")
# Discover tasks.py in every installed app.
app.autodiscover_tasks()
