"""
Root URL configuration — Crontral.

Struktur endpoint (bakal diisi di tahap berikutnya, saat build fitur auth/API):
  /api/auth/...          -> apps.accounts.urls
  /api/servers/...       -> apps.servers.urls
  /api/cron-jobs/...     -> apps.cron_jobs.urls
  /api/logs/...          -> apps.logs.urls
  /api/ai-detection/...  -> apps.ai_detection.urls
"""
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/auth/', include('apps.accounts.urls')),
    path('api/servers/', include('apps.servers.urls')),
    path('api/cron-jobs/', include('apps.cron_jobs.urls')),
    path('api/logs/', include('apps.logs.urls')),
    path('api/ai-detection/', include('apps.ai_detection.urls')),
]
