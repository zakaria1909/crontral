import uuid

from django.conf import settings
from django.db import models

from apps.servers.models import Server


class JobStatus(models.TextChoices):
    ACTIVE = 'active', 'Active'
    PAUSED = 'paused', 'Paused'
    DISABLED = 'disabled', 'Disabled'


class ExecutionStatus(models.TextChoices):
    RUNNING = 'running', 'Running'
    SUCCESS = 'success', 'Success'
    FAILED = 'failed', 'Failed'


class CronJob(models.Model):
    """
    Definisi job. Sidebar: Cron Jobs > Semua Job / Tambah Job / Scheduler.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150)
    description = models.TextField(null=True, blank=True)

    server = models.ForeignKey(Server, on_delete=models.CASCADE, related_name='cron_jobs')
    command = models.TextField(help_text='Command/script yang dijalankan di server tujuan')
    cron_expression = models.CharField(max_length=100, help_text="format cron, mis. '*/5 * * * *'")
    timeout_seconds = models.PositiveIntegerField(default=300)

    status = models.CharField(max_length=20, choices=JobStatus.choices, default=JobStatus.ACTIVE)

    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='cron_jobs')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'cron_jobs'
        ordering = ['-created_at']

    def __str__(self):
        return self.name


class JobExecution(models.Model):
    """
    Riwayat tiap kali job dijalankan. Sidebar: Cron Jobs > History,
    dan juga sumber data untuk Logs (Success/Failed/Export) & AI Detection.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    cron_job = models.ForeignKey(CronJob, on_delete=models.CASCADE, related_name='executions')

    status = models.CharField(max_length=20, choices=ExecutionStatus.choices, default=ExecutionStatus.RUNNING)
    exit_code = models.IntegerField(null=True, blank=True)

    started_at = models.DateTimeField()
    finished_at = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.FloatField(null=True, blank=True)

    stdout_log = models.TextField(null=True, blank=True)
    stderr_log = models.TextField(null=True, blank=True)

    # Snapshot resource saat eksekusi — dipakai sebagai feature AI detection
    cpu_usage_percent = models.FloatField(null=True, blank=True)
    ram_usage_percent = models.FloatField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'job_executions'
        ordering = ['-started_at']
        indexes = [
            models.Index(fields=['cron_job', '-started_at']),
            models.Index(fields=['status']),
        ]

    def __str__(self):
        return f'{self.cron_job.name} - {self.status} @ {self.started_at}'
