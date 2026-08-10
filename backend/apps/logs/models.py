import uuid

from django.conf import settings
from django.db import models


class ExportFormat(models.TextChoices):
    CSV = 'csv', 'CSV'
    PDF = 'pdf', 'PDF'
    JSON = 'json', 'JSON'


class LogExportRequest(models.Model):
    """
    Sidebar: Logs > Export.
    Catatan: tab 'Success' & 'Failed' cukup query JobExecution
    (apps.cron_jobs.models.JobExecution) dengan filter status —
    tidak perlu tabel terpisah. Model ini hanya melacak riwayat export.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    requested_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='log_exports')

    format = models.CharField(max_length=10, choices=ExportFormat.choices, default=ExportFormat.CSV)
    filters = models.JSONField(default=dict, blank=True, help_text='Filter yang dipakai: server, status, tanggal, dll')
    file_path = models.CharField(max_length=500, null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'log_export_requests'
        ordering = ['-created_at']

    def __str__(self):
        return f'Export {self.format} by {self.requested_by} @ {self.created_at}'
