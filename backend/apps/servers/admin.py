from django.contrib import admin

from .models import Server, ServerResourceMetric


@admin.register(Server)
class ServerAdmin(admin.ModelAdmin):
    list_display = ('name', 'ip_address', 'status', 'last_heartbeat', 'created_by', 'created_at')
    list_filter = ('status',)
    search_fields = ('name', 'ip_address', 'host')


@admin.register(ServerResourceMetric)
class ServerResourceMetricAdmin(admin.ModelAdmin):
    list_display = ('server', 'cpu_usage_percent', 'ram_usage_percent', 'disk_usage_percent', 'recorded_at')
    list_filter = ('server',)
    date_hierarchy = 'recorded_at'
