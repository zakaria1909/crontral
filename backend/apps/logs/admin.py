from django.contrib import admin

from .models import LogExportRequest


@admin.register(LogExportRequest)
class LogExportRequestAdmin(admin.ModelAdmin):
    list_display = ('format', 'requested_by', 'created_at')
    list_filter = ('format',)
