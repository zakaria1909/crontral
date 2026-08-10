import uuid

from django.conf import settings
from django.db import models


class ServerStatus(models.TextChoices):
    ONLINE = 'online', 'Online'
    OFFLINE = 'offline', 'Offline'
    UNKNOWN = 'unknown', 'Unknown'


class Server(models.Model):
    """
    Represents a remote 'Agent Server' yang menjalankan cron job lokal.
    Sidebar: Server > Daftar Server.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='servers', null=True,
    )
    name = models.CharField(max_length=100)
    host = models.CharField(max_length=255, help_text='Hostname atau domain')
    ip_address = models.GenericIPAddressField()
    ssh_port = models.PositiveIntegerField(default=22)
    agent_api_key = models.CharField(max_length=255, unique=True, help_text='Dipakai agent untuk auth ke Central API')

    os_info = models.CharField(max_length=100, null=True, blank=True)
    status = models.CharField(max_length=20, choices=ServerStatus.choices, default=ServerStatus.UNKNOWN)
    last_heartbeat = models.DateTimeField(null=True, blank=True)

    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='servers')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'servers'
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.ip_address})'


class ServerResourceMetric(models.Model):
    """
    Time-series resource usage per server, dikirim berkala oleh agent.
    Sidebar: Server > Monitoring / Resource.
    Ini juga sumber fitur (CPU, RAM) untuk model AI Anomaly Detection.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    server = models.ForeignKey(Server, on_delete=models.CASCADE, related_name='metrics')

    cpu_usage_percent = models.FloatField()
    ram_usage_percent = models.FloatField()
    disk_usage_percent = models.FloatField(null=True, blank=True)
    load_average = models.FloatField(null=True, blank=True)

    recorded_at = models.DateTimeField(db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'server_resource_metrics'
        ordering = ['-recorded_at']
        indexes = [
            models.Index(fields=['server', '-recorded_at']),
        ]

    def __str__(self):
        return f'{self.server.name} @ {self.recorded_at}'
